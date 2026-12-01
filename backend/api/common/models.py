################################################
# Author                : DINESHKUMAR A
# Created Date          : 13th MAY, 2026
# Last Date Modified    : 27th NOV, 2026
# Last Modified By      : DINESHKUMAR A
# Description           : This file is used to define the database models for the API.
################################################

# coding: utf-8

import enum
import uuid
from datetime import datetime, timezone
from sqlalchemy import (
    Column,
    String,
    DateTime,
    Date,
    Time,
    Boolean,
    ForeignKey,
    Enum,
    Integer,
    Float,
    Numeric,
    Text,
    CheckConstraint,
    Computed,
    Index,
    UniqueConstraint,
    text
)

from sqlalchemy.dialects.postgresql import (
    UUID,
    JSONB,
    TSRANGE,
    ExcludeConstraint,
)
from sqlalchemy.orm import declarative_base, relationship
from sqlalchemy.sql import expression


Base = declarative_base()

# =========================================================
# RESTAURANT BOOKING MODELS
# =========================================================

class Restaurant(Base):

    __tablename__ = "restaurants"

    __table_args__ = (
        CheckConstraint(
            "opening_time < closing_time",
            name="ck_restaurants_open_before_close",
        ),
        CheckConstraint(
            "slot_minutes > 0",
            name="ck_restaurants_slot_minutes_positive",
        ),
        CheckConstraint(
            "default_duration_minutes > 0",
            name="ck_restaurants_duration_positive",
        ),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(200), nullable=False)
    timezone = Column(String(64), nullable=False)
    opening_time = Column(Time, nullable=False)
    closing_time = Column(Time, nullable=False)
    slot_minutes = Column(Integer, nullable=False, default=30)
    default_duration_minutes = Column(Integer, nullable=False, default=90)
    is_active = Column(Boolean, nullable=False, default=True, server_default=text("true"))
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("now()"),
    )


class DiningTable(Base):

    __tablename__ = "dining_tables"

    __table_args__ = (
        UniqueConstraint(
            "restaurant_id",
            "table_number",
            name="uq_dining_tables_restaurant_number",
        ),
        CheckConstraint("capacity > 0", name="ck_dining_tables_capacity_positive"),
        CheckConstraint(
            "shape IN ('square', 'round', 'rectangle')",
            name="ck_dining_tables_shape",
        ),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    restaurant_id = Column(
        UUID(as_uuid=True),
        ForeignKey("restaurants.id", ondelete="CASCADE"),
        nullable=False,
    )
    table_number = Column(String(20), nullable=False)
    capacity = Column(Integer, nullable=False)
    shape = Column(String(20), nullable=False)
    position_x = Column(Float, nullable=False)
    position_y = Column(Float, nullable=False)
    position_z = Column(Float, nullable=False)
    rotation = Column(Float, nullable=False, default=0)
    is_active = Column(Boolean, nullable=False, default=True, server_default=text("true"))
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("now()"),
    )


class RestaurantSceneConfig(Base):

    __tablename__ = "restaurant_scene_config"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    restaurant_id = Column(
        UUID(as_uuid=True),
        ForeignKey("restaurants.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
    )
    config_json = Column(JSONB, nullable=False)
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("now()"),
    )
    updated_at = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("now()"),
        onupdate=lambda: datetime.now(timezone.utc),
    )


class BookingClientSession(Base):

    __tablename__ = "booking_client_sessions"

    id = Column(UUID(as_uuid=True), primary_key=True)
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("now()"),
    )


class BookingHold(Base):

    __tablename__ = "table_holds"

    __table_args__ = (
        CheckConstraint(
            "status IN ('ACTIVE', 'RELEASED', 'EXPIRED', 'CONVERTED')",
            name="ck_table_holds_status",
        ),
        CheckConstraint("guest_count > 0", name="ck_table_holds_guest_count_positive"),
        CheckConstraint("end_time > start_time", name="ck_table_holds_end_after_start"),
        Index(
            "uq_table_holds_one_active_per_session",
            "client_session_id",
            unique=True,
            postgresql_where=text("status = 'ACTIVE'"),
        ),
        Index(
            "ix_table_holds_table_slot",
            "table_id",
            "reservation_date",
            "status",
            "expires_at",
        ),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    restaurant_id = Column(
        UUID(as_uuid=True),
        ForeignKey("restaurants.id", ondelete="CASCADE"),
        nullable=False,
    )
    table_id = Column(
        UUID(as_uuid=True),
        ForeignKey("dining_tables.id", ondelete="CASCADE"),
        nullable=False,
    )
    client_session_id = Column(
        UUID(as_uuid=True),
        ForeignKey("booking_client_sessions.id", ondelete="CASCADE"),
        nullable=False,
    )
    guest_count = Column(Integer, nullable=False)
    reservation_date = Column(Date, nullable=False)
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)
    status = Column(String(20), nullable=False, default="ACTIVE")
    session_token_hash = Column(String(64), nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("now()"),
    )


class Booking(Base):

    __tablename__ = "bookings"

    __table_args__ = (
        UniqueConstraint("reference", name="uq_bookings_reference"),
        CheckConstraint(
            "status IN ('CONFIRMED', 'CANCELLED')",
            name="ck_bookings_status",
        ),
        CheckConstraint("guest_count > 0", name="ck_bookings_guest_count_positive"),
        CheckConstraint("end_time > start_time", name="ck_bookings_end_after_start"),
        Index("ix_bookings_table_date_status", "table_id", "reservation_date", "status"),
        ExcludeConstraint(
            ("table_id", "="),
            ("slot", "&&"),
            where=text("status = 'CONFIRMED'"),
            using="gist",
            name="ex_bookings_confirmed_table_slot",
        ),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    reference = Column(String(11), nullable=False)
    restaurant_id = Column(
        UUID(as_uuid=True),
        ForeignKey("restaurants.id", ondelete="CASCADE"),
        nullable=False,
    )
    table_id = Column(
        UUID(as_uuid=True),
        ForeignKey("dining_tables.id", ondelete="CASCADE"),
        nullable=False,
    )
    customer_name = Column(String(120), nullable=False)
    customer_phone = Column(String(16), nullable=False)
    guest_count = Column(Integer, nullable=False)
    reservation_date = Column(Date, nullable=False)
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)
    slot = Column(
        TSRANGE,
        Computed(
            "tsrange(reservation_date + start_time, reservation_date + end_time, '[)')",
            persisted=True,
        ),
        nullable=False,
    )
    status = Column(String(20), nullable=False, default="CONFIRMED")
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("now()"),
    )
    updated_at = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("now()"),
        onupdate=lambda: datetime.now(timezone.utc),
    )
    cancelled_at = Column(DateTime(timezone=True), nullable=True)
