################################################
# Author                : DINESHKUMAR A
# Created Date          : 01st DEC, 2026
# Last Date Modified    : 01st DEC, 2026
# Last Modified By      : DINESHKUMAR A
# Description           : Reservation API behavior and PostgreSQL concurrency tests
################################################

from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from uuid import UUID, uuid4

from api.common.models import BookingHold
from api.common.session import Session
from api.reservations.schemas import normalize_phone_number


def _hold_payload(table_id, slot, session_id=None, guest_count=2):
    return {
        "table_id": table_id,
        "client_session_id": str(session_id or uuid4()),
        "reservation_date": slot["reservation_date"],
        "start_time": slot["start_time"],
        "guest_count": guest_count,
    }


def _release_hold(client, hold_data):
    return client.delete(
        "/holds/" + hold_data["hold_id"],
        headers={"X-Hold-Session": hold_data["session_token"]},
    )


def test_phone_normalization_defaults_to_india_and_accepts_e164():
    assert normalize_phone_number("98765 43210") == "+919876543210"
    assert normalize_phone_number("098765-43210") == "+919876543210"
    assert normalize_phone_number("+91 98765 43210") == "+919876543210"
    assert normalize_phone_number("+14155552671") == "+14155552671"


def test_health_endpoint_checks_database_readiness(client):
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_invalid_table_and_slot_requests_are_rejected(client, future_slot):
    invalid_table = client.post(
        "/holds",
        json=_hold_payload(str(uuid4()), future_slot),
    )
    assert invalid_table.status_code == 404
    assert invalid_table.json()["code"] == "NOT_FOUND"

    invalid_slot = client.get(
        "/availability",
        params={**future_slot, "start_time": "11:15", "guest_count": 2},
    )
    assert invalid_slot.status_code == 422
    assert invalid_slot.json()["code"] == "INVALID_SLOT"


def test_hold_can_be_rehydrated_and_released(client, seed_data, future_slot):
    session_id = uuid4()
    response = client.post(
        "/holds",
        json=_hold_payload(seed_data["table_id"], future_slot, session_id),
    )
    assert response.status_code == 201
    hold_data = response.json()["data"]
    assert hold_data["expires_in_seconds"] == 300
    assert hold_data["table_id"] == seed_data["table_id"]

    invalid_token = client.get(
        "/holds/" + hold_data["hold_id"],
        headers={"X-Hold-Session": "x" * 32},
    )
    assert invalid_token.status_code == 403
    assert invalid_token.json()["code"] == "HOLD_FORBIDDEN"

    refreshed = client.get(
        "/holds/" + hold_data["hold_id"],
        headers={"X-Hold-Session": hold_data["session_token"]},
    )
    assert refreshed.status_code == 200
    assert refreshed.json()["data"]["status"] == "ACTIVE"

    availability = client.get(
        "/availability",
        params={
            **future_slot,
            "guest_count": 2,
            "client_session_id": str(session_id),
        },
    )
    table = next(
        row
        for row in availability.json()["data"]["tables"]
        if row["id"] == seed_data["table_id"]
    )
    assert table["status"] == "SELECTED"

    released = _release_hold(client, hold_data)
    assert released.status_code == 200
    assert released.json()["data"]["status"] == "RELEASED"


def test_new_hold_releases_the_same_sessions_previous_hold(
    client,
    seed_data,
    future_slot,
):
    session_id = uuid4()
    first = client.post(
        "/holds",
        json=_hold_payload(seed_data["table_id"], future_slot, session_id),
    )
    assert first.status_code == 201
    first_hold = first.json()["data"]

    second = client.post(
        "/holds",
        json=_hold_payload(
            seed_data["second_table_id"],
            future_slot,
            session_id,
        ),
    )
    assert second.status_code == 201
    second_hold = second.json()["data"]

    old_hold = client.get(
        "/holds/" + first_hold["hold_id"],
        headers={"X-Hold-Session": first_hold["session_token"]},
    )
    assert old_hold.status_code == 409
    assert old_hold.json()["code"] == "HOLD_INVALID"
    assert _release_hold(client, second_hold).status_code == 200


def test_expired_hold_is_removed_from_availability(client, seed_data, future_slot):
    response = client.post(
        "/holds",
        json=_hold_payload(seed_data["table_id"], future_slot),
    )
    assert response.status_code == 201
    hold_data = response.json()["data"]

    db = Session()
    try:
        db.query(BookingHold).filter(
            BookingHold.id == UUID(hold_data["hold_id"])
        ).update(
            {BookingHold.expires_at: datetime.now(timezone.utc) - timedelta(seconds=1)}
        )
        db.commit()
    finally:
        db.close()

    expired = client.get(
        "/holds/" + hold_data["hold_id"],
        headers={"X-Hold-Session": hold_data["session_token"]},
    )
    assert expired.status_code == 410
    assert expired.json()["code"] == "HOLD_EXPIRED"

    availability = client.get(
        "/availability",
        params={**future_slot, "guest_count": 2},
    )
    table = next(
        row
        for row in availability.json()["data"]["tables"]
        if row["id"] == seed_data["table_id"]
    )
    assert table["status"] == "AVAILABLE"


def test_concurrent_holds_for_one_table_only_allow_one_winner(
    client,
    seed_data,
    future_slot,
):
    payloads = [
        _hold_payload(seed_data["table_id"], future_slot),
        _hold_payload(seed_data["table_id"], future_slot),
    ]

    def create(payload):
        return client.post("/holds", json=payload)

    with ThreadPoolExecutor(max_workers=2) as executor:
        responses = list(executor.map(create, payloads))

    assert sorted(response.status_code for response in responses) == [201, 409]
    successful = next(response for response in responses if response.status_code == 201)
    released = _release_hold(client, successful.json()["data"])
    assert released.status_code == 200


def test_confirmation_preserves_half_open_slots_and_cancellation(
    client,
    seed_data,
    future_slot,
):
    first_hold_response = client.post(
        "/holds",
        json=_hold_payload(seed_data["table_id"], future_slot, guest_count=2),
    )
    assert first_hold_response.status_code == 201
    first_hold = first_hold_response.json()["data"]

    mismatched_guest_count = client.post(
        "/bookings",
        headers={"X-Hold-Session": first_hold["session_token"]},
        json={
            "hold_id": first_hold["hold_id"],
            "guest_count": 3,
            "customer_name": "Test Customer",
            "customer_phone": "9876543210",
        },
    )
    assert mismatched_guest_count.status_code == 409
    assert mismatched_guest_count.json()["code"] == "HOLD_INVALID"

    first_booking_response = client.post(
        "/bookings",
        headers={"X-Hold-Session": first_hold["session_token"]},
        json={
            "hold_id": first_hold["hold_id"],
            "guest_count": 2,
            "customer_name": "Test Customer",
            "customer_phone": "9876543210",
        },
    )
    assert first_booking_response.status_code == 201
    first_booking = first_booking_response.json()["data"]
    assert first_booking["customer_phone"] == "+919876543210"

    repeated_confirmation = client.post(
        "/bookings",
        headers={"X-Hold-Session": first_hold["session_token"]},
        json={
            "hold_id": first_hold["hold_id"],
            "guest_count": 2,
            "customer_name": "Test Customer",
            "customer_phone": "9876543210",
        },
    )
    assert repeated_confirmation.status_code == 409
    assert repeated_confirmation.json()["code"] == "HOLD_INVALID"

    occupied_slot = client.get(
        "/availability",
        params={**future_slot, "guest_count": 2},
    )
    occupied_table = next(
        row
        for row in occupied_slot.json()["data"]["tables"]
        if row["id"] == seed_data["table_id"]
    )
    assert occupied_table["status"] == "BOOKED"

    adjacent_slot = {**future_slot, "start_time": "12:30"}
    second_hold_response = client.post(
        "/holds",
        json=_hold_payload(seed_data["table_id"], adjacent_slot, guest_count=2),
    )
    assert second_hold_response.status_code == 201
    second_hold = second_hold_response.json()["data"]
    second_booking_response = client.post(
        "/bookings",
        headers={"X-Hold-Session": second_hold["session_token"]},
        json={
            "hold_id": second_hold["hold_id"],
            "guest_count": 2,
            "customer_name": "Test Customer",
            "customer_phone": "9876543210",
        },
    )
    assert second_booking_response.status_code == 201
    second_booking = second_booking_response.json()["data"]

    public_booking = client.get(
        "/bookings/" + first_booking["booking_reference"]
    )
    assert public_booking.status_code == 200
    assert public_booking.json()["data"]["customer_phone"] == "******3210"

    for booking in (first_booking, second_booking):
        wrong_phone = client.post(
            "/bookings/cancel",
            json={
                "booking_reference": booking["booking_reference"],
                "customer_phone": "9876543212",
            },
        )
        assert wrong_phone.status_code == 404
        assert wrong_phone.json()["code"] == "NOT_FOUND"

        cancelled = client.post(
            "/bookings/cancel",
            json={
                "booking_reference": booking["booking_reference"],
                "customer_phone": "9876543210",
            },
        )
        assert cancelled.status_code == 200
        assert cancelled.json()["data"]["status"] == "CANCELLED"
    repeated_cancel = client.post(
        "/bookings/cancel",
        json={
            "booking_reference": first_booking["booking_reference"],
            "customer_phone": "9876543210",
        },
    )
    assert repeated_cancel.status_code == 409
    assert repeated_cancel.json()["code"] == "ALREADY_CANCELLED"
