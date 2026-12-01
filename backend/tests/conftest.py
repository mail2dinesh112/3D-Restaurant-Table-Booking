################################################
# Author                : DINESHKUMAR A
# Created Date          : 01st DEC, 2026
# Last Date Modified    : 01st DEC, 2026
# Last Modified By      : DINESHKUMAR A
# Description           : PostgreSQL reservation test fixtures
################################################

from datetime import date, timedelta
from secrets import randbelow

import pytest
from fastapi.testclient import TestClient

from api.common.models import DiningTable, Restaurant
from api.common.router import app
from api.common.session import Session


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture(scope="session")
def seed_data():
    db = Session()
    try:
        restaurant = (
            db.query(Restaurant)
            .filter(Restaurant.is_active.is_(True))
            .order_by(Restaurant.id)
            .first()
        )
        if restaurant is None:
            raise RuntimeError("Run the restaurant booking migration before tests.")
        table = (
            db.query(DiningTable)
            .filter(
                DiningTable.restaurant_id == restaurant.id,
                DiningTable.is_active.is_(True),
                DiningTable.table_number == "T01",
            )
            .first()
        )
        second_table = (
            db.query(DiningTable)
            .filter(
                DiningTable.restaurant_id == restaurant.id,
                DiningTable.is_active.is_(True),
                DiningTable.table_number == "T02",
            )
            .first()
        )
        if table is None or second_table is None:
            raise RuntimeError("The restaurant table seed is incomplete.")
        return {
            "restaurant_id": str(restaurant.id),
            "table_id": str(table.id),
            "second_table_id": str(second_table.id),
            "table_capacity": table.capacity,
        }
    finally:
        db.close()


@pytest.fixture
def future_slot():
    reservation_date = date.today() + timedelta(days=30 + randbelow(300))
    return {
        "reservation_date": reservation_date.isoformat(),
        "start_time": "11:00",
    }
