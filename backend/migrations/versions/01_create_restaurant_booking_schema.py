"""Create restaurant booking schema and seed the existing restaurant layout.

Revision ID: 01
Revises:
Create Date: 2026-12-01
"""

from typing import Sequence, Union
import base64
import json
from uuid import UUID

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "01"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


RESTAURANT_ID = UUID("00000000-0000-4000-8000-000000000001")
SCENE_CONFIG_ID = UUID("00000000-0000-4000-8000-000000000002")

TABLE_ROWS = [
    ("7db09ba8-48ad-4b35-9b71-000000000001", "T01", 4, "square", -8, 0, -6, 0),
    ("7db09ba8-48ad-4b35-9b71-000000000002", "T02", 2, "round", -8, 0, -3.6, 0),
    ("7db09ba8-48ad-4b35-9b71-000000000003", "T03", 4, "square", -8, 0, -1.2, 0.7854),
    ("7db09ba8-48ad-4b35-9b71-000000000004", "T04", 6, "rectangle", -8, 0, 1.2, 0),
    ("7db09ba8-48ad-4b35-9b71-000000000005", "T05", 2, "round", -8, 0, 3.6, 0),
    ("7db09ba8-48ad-4b35-9b71-000000000006", "T06", 4, "square", -8, 0, 6, 0),
    ("7db09ba8-48ad-4b35-9b71-000000000007", "T07", 2, "round", -4, 0, -6, 0),
    ("7db09ba8-48ad-4b35-9b71-000000000008", "T08", 4, "square", -4, 0, -3.6, 0),
    ("7db09ba8-48ad-4b35-9b71-000000000009", "T09", 6, "rectangle", -4, 0, -1.2, 1.5708),
    ("7db09ba8-48ad-4b35-9b71-000000000010", "T10", 2, "round", -4, 0, 1.2, 0),
    ("7db09ba8-48ad-4b35-9b71-000000000011", "T11", 4, "square", -4, 0, 3.6, 0.7854),
    ("7db09ba8-48ad-4b35-9b71-000000000012", "T12", 6, "rectangle", -4, 0, 6, 1.5708),
    ("7db09ba8-48ad-4b35-9b71-000000000013", "T13", 4, "square", 4, 0, -6, 0),
    ("7db09ba8-48ad-4b35-9b71-000000000014", "T14", 6, "rectangle", 4, 0, -3.6, 0),
    ("7db09ba8-48ad-4b35-9b71-000000000015", "T15", 2, "round", 4, 0, -1.2, 0),
    ("7db09ba8-48ad-4b35-9b71-000000000016", "T16", 4, "square", 4, 0, 1.2, 0),
    ("7db09ba8-48ad-4b35-9b71-000000000017", "T17", 6, "rectangle", 4, 0, 3.6, 1.5708),
    ("7db09ba8-48ad-4b35-9b71-000000000018", "T18", 2, "round", 4, 0, 6, 0),
]

SCENE_CONFIG = {
    "scene": {
        "name": "Modern Casual Restaurant",
        "floors": 1,
        "dimensions": {"width": 24, "depth": 18, "wallHeight": 4.2},
        "camera": {
            "startPosition": [0, 1.65, 7.8],
            "startRotation": [0, 0, 0],
            "eyeHeight": 1.65,
        },
    },
    "colliders": [
        {"id": "back-wall", "type": "box", "position": [0, 2.1, -8.95], "size": [24, 4.2, 0.3]},
        {"id": "left-wall", "type": "box", "position": [-11.95, 2.1, 0], "size": [0.3, 4.2, 18]},
        {"id": "right-wall", "type": "box", "position": [11.95, 2.1, 0], "size": [0.3, 4.2, 18]},
        {"id": "entrance-left-wall", "type": "box", "position": [-6.75, 2.1, 8.95], "size": [10.5, 4.2, 0.3]},
        {"id": "entrance-right-wall", "type": "box", "position": [6.75, 2.1, 8.95], "size": [10.5, 4.2, 0.3]},
        {"id": "reception-counter", "type": "box", "position": [-9.2, 0.65, 7.5], "size": [3.2, 1.3, 1.1]},
    ],
    "windows": [
        {"id": "left-window-north", "wall": "left", "position": [-11.78, 2.15, -5.2], "size": [3.2, 1.8]},
        {"id": "left-window-center", "wall": "left", "position": [-11.78, 2.15, 0], "size": [3.2, 1.8]},
        {"id": "left-window-south", "wall": "left", "position": [-11.78, 2.15, 5.2], "size": [3.2, 1.8]},
        {"id": "right-window-north", "wall": "right", "position": [11.78, 2.15, -5.2], "size": [3.2, 1.8]},
        {"id": "right-window-center", "wall": "right", "position": [11.78, 2.15, 0], "size": [3.2, 1.8]},
        {"id": "right-window-south", "wall": "right", "position": [11.78, 2.15, 5.2], "size": [3.2, 1.8]},
    ],
    "plants": [
        {"id": "plant-back-left", "position": [-10.7, 0, -7.5], "scale": 1},
        {"id": "plant-back-right", "position": [10.7, 0, -7.5], "scale": 1.1},
        {"id": "plant-front-right", "position": [10.7, 0, 7.4], "scale": 0.9},
    ],
    "pendants": [
        {"id": "pendant-a", "position": [-7, 3.35, -4.8]},
        {"id": "pendant-b", "position": [0, 3.35, -4.8]},
        {"id": "pendant-c", "position": [7, 3.35, -4.8]},
        {"id": "pendant-d", "position": [-7, 3.35, 1.2]},
        {"id": "pendant-e", "position": [0, 3.35, 1.2]},
        {"id": "pendant-f", "position": [7, 3.35, 1.2]},
    ],
}


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS btree_gist")

    op.create_table(
        "restaurants",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("name", sa.String(length=200), nullable=False),
        sa.Column("timezone", sa.String(length=64), nullable=False),
        sa.Column("opening_time", sa.Time(), nullable=False),
        sa.Column("closing_time", sa.Time(), nullable=False),
        sa.Column("slot_minutes", sa.Integer(), nullable=False, server_default="30"),
        sa.Column("default_duration_minutes", sa.Integer(), nullable=False, server_default="90"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.CheckConstraint("opening_time < closing_time", name="ck_restaurants_open_before_close"),
        sa.CheckConstraint("slot_minutes > 0", name="ck_restaurants_slot_minutes_positive"),
        sa.CheckConstraint("default_duration_minutes > 0", name="ck_restaurants_duration_positive"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_table(
        "dining_tables",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("restaurant_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("table_number", sa.String(length=20), nullable=False),
        sa.Column("capacity", sa.Integer(), nullable=False),
        sa.Column("shape", sa.String(length=20), nullable=False),
        sa.Column("position_x", sa.Float(), nullable=False),
        sa.Column("position_y", sa.Float(), nullable=False),
        sa.Column("position_z", sa.Float(), nullable=False),
        sa.Column("rotation", sa.Float(), nullable=False, server_default="0"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.CheckConstraint("capacity > 0", name="ck_dining_tables_capacity_positive"),
        sa.CheckConstraint("shape IN ('square', 'round', 'rectangle')", name="ck_dining_tables_shape"),
        sa.ForeignKeyConstraint(["restaurant_id"], ["restaurants.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("restaurant_id", "table_number", name="uq_dining_tables_restaurant_number"),
    )
    op.create_table(
        "restaurant_scene_config",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("restaurant_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("config_json", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.ForeignKeyConstraint(["restaurant_id"], ["restaurants.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("restaurant_id"),
    )
    op.create_table(
        "booking_client_sessions",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_table(
        "table_holds",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("restaurant_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("table_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("client_session_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("guest_count", sa.Integer(), nullable=False),
        sa.Column("reservation_date", sa.Date(), nullable=False),
        sa.Column("start_time", sa.Time(), nullable=False),
        sa.Column("end_time", sa.Time(), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False, server_default="ACTIVE"),
        sa.Column("session_token_hash", sa.String(length=64), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.CheckConstraint("status IN ('ACTIVE', 'RELEASED', 'EXPIRED', 'CONVERTED')", name="ck_table_holds_status"),
        sa.CheckConstraint("guest_count > 0", name="ck_table_holds_guest_count_positive"),
        sa.CheckConstraint("end_time > start_time", name="ck_table_holds_end_after_start"),
        sa.ForeignKeyConstraint(["restaurant_id"], ["restaurants.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["table_id"], ["dining_tables.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["client_session_id"], ["booking_client_sessions.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "uq_table_holds_one_active_per_session",
        "table_holds",
        ["client_session_id"],
        unique=True,
        postgresql_where=sa.text("status = 'ACTIVE'"),
    )
    op.create_index(
        "ix_table_holds_table_slot",
        "table_holds",
        ["table_id", "reservation_date", "status", "expires_at"],
    )
    op.create_table(
        "bookings",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("reference", sa.String(length=11), nullable=False),
        sa.Column("restaurant_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("table_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("customer_name", sa.String(length=120), nullable=False),
        sa.Column("customer_phone", sa.String(length=16), nullable=False),
        sa.Column("guest_count", sa.Integer(), nullable=False),
        sa.Column("reservation_date", sa.Date(), nullable=False),
        sa.Column("start_time", sa.Time(), nullable=False),
        sa.Column("end_time", sa.Time(), nullable=False),
        sa.Column(
            "slot",
            postgresql.TSRANGE(),
            sa.Computed(
                "tsrange(reservation_date + start_time, reservation_date + end_time, '[)')",
                persisted=True,
            ),
            nullable=False,
        ),
        sa.Column("status", sa.String(length=20), nullable=False, server_default="CONFIRMED"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.Column("cancelled_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint("status IN ('CONFIRMED', 'CANCELLED')", name="ck_bookings_status"),
        sa.CheckConstraint("guest_count > 0", name="ck_bookings_guest_count_positive"),
        sa.CheckConstraint("end_time > start_time", name="ck_bookings_end_after_start"),
        postgresql.ExcludeConstraint(
            ("table_id", "="),
            ("slot", "&&"),
            where=sa.text("status = 'CONFIRMED'"),
            using="gist",
            name="ex_bookings_confirmed_table_slot",
        ),
        sa.ForeignKeyConstraint(["restaurant_id"], ["restaurants.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["table_id"], ["dining_tables.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("reference", name="uq_bookings_reference"),
    )
    op.create_index(
        "ix_bookings_table_date_status",
        "bookings",
        ["table_id", "reservation_date", "status"],
    )

    op.execute(
        "INSERT INTO restaurants "
        "(id, name, timezone, opening_time, closing_time, slot_minutes, "
        "default_duration_minutes, is_active) VALUES "
        "('{}', 'Modern Casual Restaurant', 'Asia/Kolkata', '11:00', '23:00', "
        "30, 90, TRUE)".format(RESTAURANT_ID)
    )

    table_values = ", ".join(
        "('{}', '{}', '{}', {}, '{}', {}, {}, {}, {}, TRUE)".format(
            UUID(table_id),
            RESTAURANT_ID,
            table_number,
            capacity,
            shape,
            x,
            y,
            z,
            rotation,
        )
        for table_id, table_number, capacity, shape, x, y, z, rotation in TABLE_ROWS
    )
    op.execute(
        "INSERT INTO dining_tables "
        "(id, restaurant_id, table_number, capacity, shape, position_x, "
        "position_y, position_z, rotation, is_active) VALUES " + table_values
    )

    config_json = base64.b64encode(
        json.dumps(SCENE_CONFIG, separators=(",", ":")).encode("utf-8")
    ).decode("ascii")
    op.execute(
        "INSERT INTO restaurant_scene_config (id, restaurant_id, config_json) "
        "VALUES ('{}', '{}', "
        "convert_from(decode('{}', 'base64'), 'UTF8')::jsonb)".format(
            SCENE_CONFIG_ID,
            RESTAURANT_ID,
            config_json,
        )
    )


def downgrade() -> None:
    op.drop_index("ix_bookings_table_date_status", table_name="bookings")
    op.drop_table("bookings")
    op.drop_index("ix_table_holds_table_slot", table_name="table_holds")
    op.drop_index("uq_table_holds_one_active_per_session", table_name="table_holds")
    op.drop_table("table_holds")
    op.drop_table("booking_client_sessions")
    op.drop_table("restaurant_scene_config")
    op.drop_table("dining_tables")
    op.drop_table("restaurants")
