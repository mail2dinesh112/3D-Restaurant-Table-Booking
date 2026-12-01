################################################
# Author                : DINESHKUMAR A
# Created Date          : 01st DEC, 2026
# Last Date Modified    : 01st DEC, 2026
# Last Modified By      : DINESHKUMAR A
# Description           : Reservation availability, hold, and booking services
################################################

import hashlib
import hmac
import secrets
from datetime import date, datetime, time, timedelta, timezone
from typing import Dict, Optional
from uuid import UUID, uuid4
from zoneinfo import ZoneInfo

from sqlalchemy import func
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from api.common.errors import APIError
from api.common.models import (
    Booking,
    BookingClientSession,
    BookingHold,
    DiningTable,
    Restaurant,
    RestaurantSceneConfig,
)
from api.reservations.schemas import (
    AvailabilityRequestModel,
    BookingCancellationRequestModel,
    BookingConfirmRequestModel,
    HoldCreateRequestModel,
)


HOLD_DURATION = timedelta(minutes=5)
BOOKING_REFERENCE_ALPHABET = "23456789ACDEFGHJKLMNPQRSTUVWXYZ"


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _constraint_name(error: IntegrityError) -> Optional[str]:
    diagnostic = getattr(error.orig, "diag", None)
    return getattr(diagnostic, "constraint_name", None)


def _get_restaurant(db: Session) -> Restaurant:
    restaurant = (
        db.query(Restaurant)
        .filter(Restaurant.is_active.is_(True))
        .order_by(Restaurant.id)
        .first()
    )
    if restaurant is None:
        raise APIError(404, "NOT_FOUND", "Restaurant was not found.")
    return restaurant


def _slot_end(
    db: Session,
    restaurant: Restaurant,
    reservation_date: date,
    start_time: time,
    guest_count: int,
) -> time:
    max_capacity = (
        db.query(func.max(DiningTable.capacity))
        .filter(
            DiningTable.restaurant_id == restaurant.id,
            DiningTable.is_active.is_(True),
        )
        .scalar()
    )
    if guest_count < 1 or guest_count > (max_capacity or 0):
        raise APIError(
            422,
            "INVALID_GUEST_COUNT",
            "Guest count is outside the restaurant's supported range.",
        )

    opening_minutes = restaurant.opening_time.hour * 60 + restaurant.opening_time.minute
    start_minutes = start_time.hour * 60 + start_time.minute
    if (
        start_time.second != 0
        or start_time.microsecond != 0
        or start_minutes < opening_minutes
        or (start_minutes - opening_minutes) % restaurant.slot_minutes != 0
    ):
        raise APIError(
            422,
            "INVALID_SLOT",
            "Start time must be within operating hours and on an offered slot.",
        )

    start_local = datetime.combine(reservation_date, start_time).replace(
        tzinfo=ZoneInfo(restaurant.timezone)
    )
    if start_local <= datetime.now(ZoneInfo(restaurant.timezone)):
        raise APIError(
            422,
            "BOOKING_IN_PAST",
            "Reservation start time must be in the future.",
        )

    end_local = datetime.combine(reservation_date, start_time) + timedelta(
        minutes=restaurant.default_duration_minutes
    )
    end_time = end_local.time()
    if end_time <= start_time or end_time > restaurant.closing_time:
        raise APIError(
            422,
            "INVALID_SLOT",
            "Reservation must finish before the restaurant closes.",
        )
    return end_time


def _expire_stale_holds(db: Session, now: datetime) -> int:
    return (
        db.query(BookingHold)
        .filter(
            BookingHold.status == "ACTIVE",
            BookingHold.expires_at <= now,
        )
        .update(
            {BookingHold.status: "EXPIRED"},
            synchronize_session=False,
        )
    )


def _slot_is_booked(
    db: Session,
    table_id: UUID,
    reservation_date: date,
    start_time: time,
    end_time: time,
) -> bool:
    return (
        db.query(Booking.id)
        .filter(
            Booking.table_id == table_id,
            Booking.reservation_date == reservation_date,
            Booking.status == "CONFIRMED",
            Booking.start_time < end_time,
            Booking.end_time > start_time,
        )
        .first()
        is not None
    )


def _slot_is_held(
    db: Session,
    table_id: UUID,
    reservation_date: date,
    start_time: time,
    end_time: time,
    now: datetime,
    excluding_session_id: Optional[UUID] = None,
) -> bool:
    query = db.query(BookingHold.id).filter(
        BookingHold.table_id == table_id,
        BookingHold.reservation_date == reservation_date,
        BookingHold.status == "ACTIVE",
        BookingHold.expires_at > now,
        BookingHold.start_time < end_time,
        BookingHold.end_time > start_time,
    )
    if excluding_session_id is not None:
        query = query.filter(BookingHold.client_session_id != excluding_session_id)
    return query.first() is not None


def _time_string(value: time) -> str:
    return value.isoformat(timespec="minutes")


def _table_data(table: DiningTable) -> dict:
    return {
        "id": str(table.id),
        "table_number": table.table_number,
        "capacity": table.capacity,
        "shape": table.shape,
        "position": [table.position_x, table.position_y, table.position_z],
        "rotation": table.rotation,
        "is_active": table.is_active,
    }


def get_availability(db: Session, request: AvailabilityRequestModel) -> dict:
    now = _utc_now()
    with db.begin():
        _expire_stale_holds(db, now)
        restaurant = _get_restaurant(db)
        end_time = _slot_end(
            db,
            restaurant,
            request.reservation_date,
            request.start_time,
            request.guest_count,
        )
        tables = (
            db.query(DiningTable)
            .filter(DiningTable.restaurant_id == restaurant.id)
            .order_by(DiningTable.table_number)
            .all()
        )
        table_ids = [table.id for table in tables]
        booked_ids = {
            row[0]
            for row in (
                db.query(Booking.table_id)
                .filter(
                    Booking.table_id.in_(table_ids),
                    Booking.reservation_date == request.reservation_date,
                    Booking.status == "CONFIRMED",
                    Booking.start_time < end_time,
                    Booking.end_time > request.start_time,
                )
                .all()
            )
        }
        active_holds = (
            db.query(BookingHold)
            .filter(
                BookingHold.table_id.in_(table_ids),
                BookingHold.reservation_date == request.reservation_date,
                BookingHold.status == "ACTIVE",
                BookingHold.expires_at > now,
                BookingHold.start_time < end_time,
                BookingHold.end_time > request.start_time,
            )
            .all()
        )
        holds_by_table: Dict[UUID, list] = {}
        for hold in active_holds:
            holds_by_table.setdefault(hold.table_id, []).append(hold)

        scene_config = (
            db.query(RestaurantSceneConfig)
            .filter(RestaurantSceneConfig.restaurant_id == restaurant.id)
            .first()
        )
        table_results = []
        for table in tables:
            result = _table_data(table)
            if not table.is_active:
                status = "INACTIVE"
            elif table.capacity < request.guest_count:
                status = "TOO_SMALL"
            elif table.id in booked_ids:
                status = "BOOKED"
            else:
                table_holds = holds_by_table.get(table.id, [])
                own_hold = next(
                    (
                        hold
                        for hold in table_holds
                        if request.client_session_id is not None
                        and hold.client_session_id == request.client_session_id
                    ),
                    None,
                )
                if own_hold is not None:
                    status = "SELECTED"
                    result["hold_id"] = str(own_hold.id)
                elif table_holds:
                    status = "HELD"
                else:
                    status = "AVAILABLE"
            result["status"] = status
            table_results.append(result)

        data = {
            "restaurant": {
                "id": str(restaurant.id),
                "name": restaurant.name,
                "timezone": restaurant.timezone,
                "opening_time": _time_string(restaurant.opening_time),
                "closing_time": _time_string(restaurant.closing_time),
                "slot_minutes": restaurant.slot_minutes,
                "default_duration_minutes": restaurant.default_duration_minutes,
            },
            "reservation_date": request.reservation_date.isoformat(),
            "start_time": _time_string(request.start_time),
            "end_time": _time_string(end_time),
            "guest_count": request.guest_count,
            "scene_config": scene_config.config_json if scene_config else None,
            "tables": table_results,
        }
    return data


def create_hold(db: Session, request: HoldCreateRequestModel) -> dict:
    now = _utc_now()
    session_token = secrets.token_urlsafe(32)
    token_hash = hashlib.sha256(session_token.encode("utf-8")).hexdigest()

    try:
        with db.begin():
            db.execute(
                insert(BookingClientSession)
                .values(id=request.client_session_id)
                .on_conflict_do_nothing(index_elements=["id"])
            )
            db.query(BookingClientSession).filter(
                BookingClientSession.id == request.client_session_id
            ).with_for_update().one()

            active_session_holds = (
                db.query(BookingHold)
                .filter(
                    BookingHold.client_session_id == request.client_session_id,
                    BookingHold.status == "ACTIVE",
                )
                .with_for_update()
                .all()
            )
            for hold in active_session_holds:
                hold.status = (
                    "EXPIRED" if hold.expires_at <= now else "RELEASED"
                )

            table = (
                db.query(DiningTable)
                .filter(
                    DiningTable.id == request.table_id,
                    DiningTable.is_active.is_(True),
                )
                .with_for_update()
                .first()
            )
            if table is None:
                raise APIError(404, "NOT_FOUND", "Dining table was not found.")

            restaurant = (
                db.query(Restaurant)
                .filter(
                    Restaurant.id == table.restaurant_id,
                    Restaurant.is_active.is_(True),
                )
                .first()
            )
            if restaurant is None:
                raise APIError(404, "NOT_FOUND", "Restaurant was not found.")

            end_time = _slot_end(
                db,
                restaurant,
                request.reservation_date,
                request.start_time,
                request.guest_count,
            )
            if request.guest_count > table.capacity:
                raise APIError(
                    409,
                    "TABLE_UNAVAILABLE",
                    "This table cannot accommodate the requested party size.",
                )

            if _slot_is_booked(
                db,
                table.id,
                request.reservation_date,
                request.start_time,
                end_time,
            ) or _slot_is_held(
                db,
                table.id,
                request.reservation_date,
                request.start_time,
                end_time,
                now,
                request.client_session_id,
            ):
                raise APIError(
                    409,
                    "TABLE_UNAVAILABLE",
                    "This table is no longer available for the selected time.",
                )

            expires_at = now + HOLD_DURATION
            hold = BookingHold(
                id=uuid4(),
                restaurant_id=restaurant.id,
                table_id=table.id,
                client_session_id=request.client_session_id,
                guest_count=request.guest_count,
                reservation_date=request.reservation_date,
                start_time=request.start_time,
                end_time=end_time,
                status="ACTIVE",
                session_token_hash=token_hash,
                expires_at=expires_at,
            )
            db.add(hold)
            db.flush()
            hold_data = {
                "hold_id": str(hold.id),
                "session_token": session_token,
                "status": hold.status,
                "table_id": str(table.id),
                "table": _table_data(table),
                "guest_count": hold.guest_count,
                "reservation_date": hold.reservation_date.isoformat(),
                "start_time": _time_string(hold.start_time),
                "end_time": _time_string(hold.end_time),
                "expires_at": expires_at.isoformat(),
                "expires_in_seconds": int(HOLD_DURATION.total_seconds()),
            }
    except IntegrityError as error:
        if _constraint_name(error) == "uq_table_holds_one_active_per_session":
            raise APIError(
                409,
                "TABLE_UNAVAILABLE",
                "An active hold for this session could not be replaced.",
            ) from error
        raise
    return hold_data


def _hold_response(hold: BookingHold) -> dict:
    return {
        "hold_id": str(hold.id),
        "status": hold.status,
        "table_id": str(hold.table_id),
        "guest_count": hold.guest_count,
        "reservation_date": hold.reservation_date.isoformat(),
        "start_time": _time_string(hold.start_time),
        "end_time": _time_string(hold.end_time),
        "expires_at": hold.expires_at.isoformat(),
        "expires_in_seconds": max(
            0,
            int((hold.expires_at - _utc_now()).total_seconds()),
        ),
    }


def _verify_hold_token(hold: BookingHold, token: str) -> None:
    supplied_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
    if not hmac.compare_digest(hold.session_token_hash, supplied_hash):
        raise APIError(403, "HOLD_FORBIDDEN", "Hold credentials are invalid.")


def get_hold(db: Session, hold_id: UUID, session_token: str) -> dict:
    expired = False
    with db.begin():
        hold = (
            db.query(BookingHold)
            .filter(BookingHold.id == hold_id)
            .with_for_update()
            .first()
        )
        if hold is None:
            raise APIError(404, "NOT_FOUND", "Hold was not found.")
        _verify_hold_token(hold, session_token)
        if hold.status == "ACTIVE" and hold.expires_at <= _utc_now():
            hold.status = "EXPIRED"
        expired = hold.status == "EXPIRED"
        if not expired and hold.status != "ACTIVE":
            raise APIError(409, "HOLD_INVALID", "Hold is no longer active.")
        if not expired:
            result = _hold_response(hold)
    if expired:
        raise APIError(410, "HOLD_EXPIRED", "Hold has expired.")
    return result


def release_hold(db: Session, hold_id: UUID, session_token: str) -> dict:
    expired = False
    with db.begin():
        hold = (
            db.query(BookingHold)
            .filter(BookingHold.id == hold_id)
            .with_for_update()
            .first()
        )
        if hold is None:
            raise APIError(404, "NOT_FOUND", "Hold was not found.")
        _verify_hold_token(hold, session_token)
        if hold.status == "ACTIVE" and hold.expires_at <= _utc_now():
            hold.status = "EXPIRED"
        expired = hold.status == "EXPIRED"
        if not expired and hold.status != "ACTIVE":
            raise APIError(409, "HOLD_INVALID", "Hold is no longer active.")
        if not expired:
            hold.status = "RELEASED"
            result = {"hold_id": str(hold.id), "status": hold.status}
    if expired:
        raise APIError(410, "HOLD_EXPIRED", "Hold has expired.")
    return result


def _new_booking_reference() -> str:
    return "UD-" + "".join(
        secrets.choice(BOOKING_REFERENCE_ALPHABET) for _ in range(8)
    )


def create_booking(
    db: Session,
    request: BookingConfirmRequestModel,
    session_token: str,
) -> dict:
    session_id = (
        db.query(BookingHold.client_session_id)
        .filter(BookingHold.id == request.hold_id)
        .scalar()
    )
    db.rollback()
    if session_id is None:
        raise APIError(404, "NOT_FOUND", "Hold was not found.")

    try:
        with db.begin():
            db.query(BookingClientSession).filter(
                BookingClientSession.id == session_id
            ).with_for_update().first()
            hold = (
                db.query(BookingHold)
                .filter(BookingHold.id == request.hold_id)
                .with_for_update()
                .first()
            )
            if hold is None:
                raise APIError(404, "NOT_FOUND", "Hold was not found.")
            _verify_hold_token(hold, session_token)
            if hold.status == "ACTIVE" and hold.expires_at <= _utc_now():
                hold.status = "EXPIRED"
            if hold.status == "EXPIRED":
                raise APIError(410, "HOLD_EXPIRED", "Hold has expired.")
            if hold.status != "ACTIVE":
                raise APIError(409, "HOLD_INVALID", "Hold is no longer active.")
            if request.guest_count != hold.guest_count:
                raise APIError(
                    409,
                    "HOLD_INVALID",
                    "Guest count does not match the held reservation.",
                )

            table = (
                db.query(DiningTable)
                .filter(
                    DiningTable.id == hold.table_id,
                    DiningTable.is_active.is_(True),
                )
                .with_for_update()
                .first()
            )
            if table is None:
                raise APIError(
                    409,
                    "TABLE_UNAVAILABLE",
                    "This table is no longer available.",
                )
            restaurant = (
                db.query(Restaurant)
                .filter(
                    Restaurant.id == hold.restaurant_id,
                    Restaurant.is_active.is_(True),
                )
                .first()
            )
            if restaurant is None:
                raise APIError(
                    409,
                    "TABLE_UNAVAILABLE",
                    "This restaurant is no longer accepting reservations.",
                )
            expected_end = _slot_end(
                db,
                restaurant,
                hold.reservation_date,
                hold.start_time,
                hold.guest_count,
            )
            if (
                hold.guest_count > table.capacity
                or expected_end != hold.end_time
                or _slot_is_booked(
                    db,
                    table.id,
                    hold.reservation_date,
                    hold.start_time,
                    hold.end_time,
                )
            ):
                raise APIError(
                    409,
                    "TABLE_UNAVAILABLE",
                    "This table is no longer available.",
                )

            booking = None
            for _ in range(8):
                candidate = Booking(
                    id=uuid4(),
                    reference=_new_booking_reference(),
                    restaurant_id=hold.restaurant_id,
                    table_id=hold.table_id,
                    customer_name=request.customer_name,
                    customer_phone=request.customer_phone,
                    guest_count=hold.guest_count,
                    reservation_date=hold.reservation_date,
                    start_time=hold.start_time,
                    end_time=hold.end_time,
                    status="CONFIRMED",
                )
                try:
                    with db.begin_nested():
                        db.add(candidate)
                        db.flush()
                    booking = candidate
                    break
                except IntegrityError as error:
                    if _constraint_name(error) != "uq_bookings_reference":
                        raise
            if booking is None:
                raise APIError(
                    500,
                    "BOOKING_REFERENCE_ERROR",
                    "Booking could not be completed. Please try again.",
                )

            hold.status = "CONVERTED"
            db.flush()
            result = {
                "id": str(booking.id),
                "booking_reference": booking.reference,
                "status": booking.status,
                "table_id": str(table.id),
                "table_number": table.table_number,
                "customer_name": booking.customer_name,
                "customer_phone": booking.customer_phone,
                "guest_count": booking.guest_count,
                "reservation_date": booking.reservation_date.isoformat(),
                "start_time": _time_string(booking.start_time),
                "end_time": _time_string(booking.end_time),
            }
    except IntegrityError as error:
        if _constraint_name(error) == "ex_bookings_confirmed_table_slot":
            raise APIError(
                409,
                "TABLE_UNAVAILABLE",
                "This table is no longer available for the selected time.",
            ) from error
        raise
    return result


def _masked_phone(phone: str) -> str:
    return "******" + phone[-4:]


def get_booking(db: Session, reference: str) -> dict:
    booking = (
        db.query(Booking)
        .filter(Booking.reference == reference)
        .first()
    )
    if booking is None:
        raise APIError(404, "NOT_FOUND", "Booking was not found.")
    table = db.query(DiningTable).filter(DiningTable.id == booking.table_id).first()
    return {
        "booking_reference": booking.reference,
        "status": booking.status,
        "table_number": table.table_number if table else None,
        "guest_count": booking.guest_count,
        "reservation_date": booking.reservation_date.isoformat(),
        "start_time": _time_string(booking.start_time),
        "end_time": _time_string(booking.end_time),
        "customer_phone": _masked_phone(booking.customer_phone),
    }


def cancel_booking(
    db: Session,
    request: BookingCancellationRequestModel,
) -> dict:
    with db.begin():
        booking = (
            db.query(Booking)
            .filter(Booking.reference == request.booking_reference)
            .with_for_update()
            .first()
        )
        if booking is None or not hmac.compare_digest(
            booking.customer_phone if booking else "",
            request.customer_phone,
        ):
            raise APIError(
                404,
                "NOT_FOUND",
                "Booking was not found for the supplied details.",
            )
        if booking.status == "CANCELLED":
            raise APIError(
                409,
                "ALREADY_CANCELLED",
                "Booking has already been cancelled.",
            )
        restaurant = _get_restaurant(db)
        booking_start = datetime.combine(
            booking.reservation_date,
            booking.start_time,
        ).replace(tzinfo=ZoneInfo(restaurant.timezone))
        if booking_start <= datetime.now(ZoneInfo(restaurant.timezone)):
            raise APIError(
                422,
                "BOOKING_IN_PAST",
                "Bookings that have already started cannot be cancelled.",
            )
        booking.status = "CANCELLED"
        booking.cancelled_at = _utc_now()
        booking.updated_at = _utc_now()
        result = {
            "booking_reference": booking.reference,
            "status": booking.status,
            "cancelled_at": booking.cancelled_at.isoformat(),
        }
    return result


def cleanup_expired_holds(db: Session) -> int:
    now = _utc_now()
    expired_count = _expire_stale_holds(db, now)
    db.commit()
    return expired_count
