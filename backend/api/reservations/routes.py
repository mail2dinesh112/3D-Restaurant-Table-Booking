################################################
# Author                : DINESHKUMAR A
# Created Date          : 01st DEC, 2026
# Last Date Modified    : 01st DEC, 2026
# Last Modified By      : DINESHKUMAR A
# Description           : Public restaurant availability and booking routes
################################################

from uuid import UUID

from fastapi import APIRouter, Depends, Header
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from api.common.rate_limit import rate_limit
from api.common.session import get_db
from api.reservations.schemas import (
    AvailabilityRequestModel,
    BookingCancellationRequestModel,
    BookingConfirmRequestModel,
    HoldCreateRequestModel,
)
from api.reservations.service import (
    cancel_booking,
    create_booking,
    create_hold,
    get_availability,
    get_booking,
    get_hold,
    release_hold,
)


router = APIRouter(tags=["Reservations"])


@router.get("/availability")
def read_availability(
    request: AvailabilityRequestModel = Depends(),
    db: Session = Depends(get_db),
):
    data = get_availability(db, request)
    return JSONResponse(
        status_code=200,
        content={"message": "Availability loaded.", "data": data},
    )


@router.post("/holds", dependencies=[Depends(rate_limit(10))])
def create_table_hold(
    request: HoldCreateRequestModel,
    db: Session = Depends(get_db),
):
    data = create_hold(db, request)
    return JSONResponse(
        status_code=201,
        content={"message": "Table held for five minutes.", "data": data},
    )


@router.get("/holds/{hold_id}")
def read_table_hold(
    hold_id: UUID,
    x_hold_session: str = Header(..., min_length=20, max_length=128),
    db: Session = Depends(get_db),
):
    data = get_hold(db, hold_id, x_hold_session)
    return JSONResponse(
        status_code=200,
        content={"message": "Hold loaded.", "data": data},
    )


@router.delete("/holds/{hold_id}")
def delete_table_hold(
    hold_id: UUID,
    x_hold_session: str = Header(..., min_length=20, max_length=128),
    db: Session = Depends(get_db),
):
    data = release_hold(db, hold_id, x_hold_session)
    return JSONResponse(
        status_code=200,
        content={"message": "Hold released.", "data": data},
    )


@router.post("/bookings", dependencies=[Depends(rate_limit(5))])
def confirm_booking(
    request: BookingConfirmRequestModel,
    x_hold_session: str = Header(..., min_length=20, max_length=128),
    db: Session = Depends(get_db),
):
    data = create_booking(db, request, x_hold_session)
    return JSONResponse(
        status_code=201,
        content={"message": "Booking confirmed.", "data": data},
    )


@router.get("/bookings/{reference}", dependencies=[Depends(rate_limit(5))])
def read_booking(reference: str, db: Session = Depends(get_db)):
    normalized_reference = reference.strip().upper()
    data = get_booking(db, normalized_reference)
    return JSONResponse(
        status_code=200,
        content={"message": "Booking loaded.", "data": data},
    )


@router.post("/bookings/cancel", dependencies=[Depends(rate_limit(5))])
def cancel_confirmed_booking(
    request: BookingCancellationRequestModel,
    db: Session = Depends(get_db),
):
    data = cancel_booking(db, request)
    return JSONResponse(
        status_code=200,
        content={"message": "Booking cancelled.", "data": data},
    )
