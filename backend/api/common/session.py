################################################
# Author                : DINESHKUMAR A
# Created Date          : 09th MAY, 2026
# Last Date Modified    : 09th MAY, 2026
# Last Modified By      : DINESHKUMAR A
# Description           : This file is used to create a database session.
################################################

import os
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.engine import URL
from sqlalchemy.pool import QueuePool
from sqlalchemy.orm import sessionmaker

load_dotenv(Path(__file__).resolve().parents[2] / ".env")

required_env_vars = [
    "DATABASE_NAME",
    "DATABASE_HOST",
    "DATABASE_PORT",
    "DATABASE_PASSWORD",
    "DATABASE_USER",
]
missing_env_vars = [env_var for env_var in required_env_vars if not os.getenv(env_var)]

if missing_env_vars:
    raise RuntimeError(
        "Missing database environment variables: " + ", ".join(missing_env_vars)
    )

CONNECTION_URL = URL.create(
   drivername="postgresql+psycopg2",
   username=os.environ["DATABASE_USER"],
   password=os.environ["DATABASE_PASSWORD"],
   host=os.environ["DATABASE_HOST"],
   port=int(os.environ["DATABASE_PORT"]),
   database=os.environ["DATABASE_NAME"],
   query={
       key: value
       for key, value in {
           "sslmode": os.getenv("DATABASE_SSLMODE"),
           "channel_binding": os.getenv("DATABASE_CHANNEL_BINDING"),
       }.items()
       if value
   },
)

engine = create_engine(
    CONNECTION_URL,
    poolclass=QueuePool,
    pool_size=10,
    max_overflow=5,
   pool_timeout=30,
    pool_recycle=1800,
   pool_pre_ping=True,
   hide_parameters=True,
)
Session   = sessionmaker(bind=engine)


def get_db():
    session = Session()
    try:
        yield session
    finally:
        session.close()
