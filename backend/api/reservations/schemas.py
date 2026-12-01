################################################
# Author                : DINESHKUMAR A
# Created Date          : 01st DEC, 2026
# Last Date Modified    : 01st DEC, 2026
# Last Modified By      : DINESHKUMAR A
# Description           : Reservation request validation and phone normalization
################################################

import re
from datetime import date, time
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, field_validator


_E164_PATTERN = re.compile(r"^\+[1-9][0-9]{7,14}$")
_BOOKING_REFERENCE_PATTERN = re.compile(r"^UD-[23456789ACDEFGHJKLMNPQRSTUVWXYZ]{8}$")


def normalize_phone_number(value: str) -> str:
    normalized = re.sub(r"[\s().-]", "", value.strip())
    if not normalized:
        raise ValueError("Enter a valid phone number.")

    if normalized.startswith("00"):
        normalized = "+" + normalized[2:]
    elif normalized.startswith("+"):
        pass
    else:
        if normalized.startswith("0"):
            normalized = normalized[1:]
        if len(normalized) == 10:
            normalized = "+91" + normalized
        elif normalized.startswith("91") and len(normalized) == 12:
            normalized = "+" + normalized
        else:
            raise ValueError("Enter a valid phone number.")

    if not _E164_PATTERN.fullmatch(normalized):
        raise ValueError("Enter a valid phone number.")

    if normalized.startswith("+91") and (
        len(normalized) != 13 or normalized[3] not in "6789"
    ):
        raise ValueError("Enter a valid Indian mobile number.")

    return normalized


class AvailabilityRequestModel(BaseModel):

    reservation_date: date
    start_time: time
    guest_count: int
    client_session_id: Optional[UUID] = None

    @field_validator("guest_count")
    @classmethod
    def validate_guest_count(cls, value: int) -> int:
        if value < 1 or value > 6:
            raise ValueError("Guest count must be between 1 and 6.")
        return value

    @field_validator("start_time")
    @classmethod
    def validate_naive_start_time(cls, value: time) -> time:
        if value.tzinfo is not None:
            raise ValueError("Start time must be a restaurant-local time.")
        return value


class HoldCreateRequestModel(AvailabilityRequestModel):

    table_id: UUID
    client_session_id: UUID


class BookingConfirmRequestModel(BaseModel):

    hold_id: UUID
    guest_count: int
    customer_name: str
    customer_phone: str

    @field_validator("guest_count")
    @classmethod
    def validate_guest_count(cls, value: int) -> int:
        if value < 1 or value > 6:
            raise ValueError("Guest count must be between 1 and 6.")
        return value

    @field_validator("customer_name")
    @classmethod
    def validate_customer_name(cls, value: str) -> str:
        normalized = value.strip()
        if not normalized or len(normalized) > 120:
            raise ValueError("Customer name must contain 1 to 120 characters.")
        if any(ord(character) < 32 for character in normalized):
            raise ValueError("Customer name contains an invalid character.")
        return normalized

    @field_validator("customer_phone")
    @classmethod
    def validate_customer_phone(cls, value: str) -> str:
        return normalize_phone_number(value)


class BookingCancellationRequestModel(BaseModel):

    booking_reference: str
    customer_phone: str

    @field_validator("booking_reference")
    @classmethod
    def validate_booking_reference(cls, value: str) -> str:
        normalized = value.strip().upper()
        if not _BOOKING_REFERENCE_PATTERN.fullmatch(normalized):
            raise ValueError("Enter a valid booking reference.")
        return normalized

    @field_validator("customer_phone")
    @classmethod
    def validate_customer_phone(cls, value: str) -> str:
        return normalize_phone_number(value)
