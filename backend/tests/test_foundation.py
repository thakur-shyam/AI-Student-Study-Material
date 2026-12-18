import asyncio
import os
import pytest
import httpx

os.environ["DATABASE_URL"] = "sqlite:///./test_foundation.db"
os.environ["APP_ENV"] = "development"
os.environ["ALLOW_DEV_AUTH_BYPASS"] = "true"

from app.core.config import get_settings

get_settings.cache_clear()

from app.database.base import Base
from app.database.session import engine, init_db
from app.main import app


@pytest.fixture(autouse=True)
def setup_db():
    Base.metadata.drop_all(bind=engine)
    init_db()
    yield
    Base.metadata.drop_all(bind=engine)


def test_health_check():
    async def _run():
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            res = await client.get("/health")
        assert res.status_code == 200
        assert res.json()["status"] == "ok"

    asyncio.run(_run())


def test_subject_crud_and_user_isolation():
    async def _run():
        headers_user_a = {"X-Dev-User-Id": "student_a"}
        headers_user_b = {"X-Dev-User-Id": "student_b"}

        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            # User A creates a subject
            create_res = await client.post(
                "/api/v1/subjects",
                json={"name": "Physics", "description": "Laws of Motion and Mechanics"},
                headers=headers_user_a,
            )
            assert create_res.status_code == 201
            subject_id = create_res.json()["id"]

            # User A sees it
            list_a = await client.get("/api/v1/subjects", headers=headers_user_a)
            assert list_a.status_code == 200
            assert len(list_a.json()) == 1
            assert list_a.json()[0]["name"] == "Physics"

            # User B does NOT see User A's subject
            list_b = await client.get("/api/v1/subjects", headers=headers_user_b)
            assert list_b.status_code == 200
            assert len(list_b.json()) == 0

            # User B cannot delete User A's subject
            del_b = await client.delete(f"/api/v1/subjects/{subject_id}", headers=headers_user_b)
            assert del_b.status_code == 404

            # User A can update and delete
            patch_a = await client.patch(
                f"/api/v1/subjects/{subject_id}",
                json={"name": "Applied Physics"},
                headers=headers_user_a,
            )
            assert patch_a.status_code == 200
            assert patch_a.json()["name"] == "Applied Physics"

            summary_a = await client.get("/api/v1/dashboard/summary", headers=headers_user_a)
            assert summary_a.status_code == 200
            assert summary_a.json()["total_subjects"] == 1

            del_a = await client.delete(f"/api/v1/subjects/{subject_id}", headers=headers_user_a)
            assert del_a.status_code == 204

    asyncio.run(_run())
