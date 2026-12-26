import copy
import re
import threading
from typing import Any

from pymongo import MongoClient
from app.config.settings import settings


class _InMemoryCursor:
    def __init__(self, docs: list[dict[str, Any]], projection: dict[str, int] | None = None):
        self._docs = docs
        self._projection = projection

    def sort(self, field: str, direction: int = 1) -> "_InMemoryCursor":
        reverse = direction < 0
        self._docs.sort(key=lambda doc: doc.get(field) or "", reverse=reverse)
        return self

    def limit(self, count: int) -> "_InMemoryCursor":
        self._docs = self._docs[:count]
        return self

    def __iter__(self):
        for doc in self._docs:
            yield _apply_projection(doc, self._projection)


def _matches_filter(doc: dict[str, Any], query: dict[str, Any]) -> bool:
    for key, expected in query.items():
        actual = doc.get(key)
        if isinstance(expected, dict) and "$regex" in expected:
            if not isinstance(actual, str) or re.search(expected["$regex"], actual) is None:
                return False
        elif actual != expected:
            return False
    return True


def _apply_projection(doc: dict[str, Any], projection: dict[str, int] | None) -> dict[str, Any]:
    copied = copy.deepcopy(doc)
    if projection:
        for key, include in projection.items():
            if not include:
                copied.pop(key, None)
    return copied


class _InMemoryCollection:
    def __init__(self):
        self._lock = threading.Lock()
        self._docs: list[dict[str, Any]] = []

    def count_documents(self, query: dict[str, Any]) -> int:
        with self._lock:
            return sum(1 for doc in self._docs if _matches_filter(doc, query))

    def insert_one(self, document: dict[str, Any]) -> None:
        with self._lock:
            self._docs.append(copy.deepcopy(document))

    def update_one(self, query: dict[str, Any], update: dict[str, Any], upsert: bool = False) -> None:
        set_values = update.get("$set", {})
        with self._lock:
            for doc in self._docs:
                if _matches_filter(doc, query):
                    doc.update(copy.deepcopy(set_values))
                    return
            if upsert:
                new_doc = copy.deepcopy(query)
                new_doc.update(copy.deepcopy(set_values))
                self._docs.append(new_doc)

    def find_one(self, query: dict[str, Any], projection: dict[str, int] | None = None) -> dict[str, Any] | None:
        with self._lock:
            for doc in self._docs:
                if _matches_filter(doc, query):
                    return _apply_projection(doc, projection)
        return None

    def find(self, query: dict[str, Any], projection: dict[str, int] | None = None) -> _InMemoryCursor:
        with self._lock:
            matched = [copy.deepcopy(doc) for doc in self._docs if _matches_filter(doc, query)]
        return _InMemoryCursor(matched, projection)


class _InMemoryDatabase:
    def __init__(self):
        self._collections: dict[str, _InMemoryCollection] = {}

    def __getitem__(self, name: str) -> _InMemoryCollection:
        if name not in self._collections:
            self._collections[name] = _InMemoryCollection()
        return self._collections[name]


client: MongoClient | None = None
_storage_mode = "in-memory"
database: Any = _InMemoryDatabase()

_uri = (settings.mongodb_uri or "").strip()
if _uri:
    try:
        _mongo_client = MongoClient(_uri, serverSelectionTimeoutMS=2000)
        _mongo_client.admin.command("ping")
        client = _mongo_client
        database = _mongo_client[settings.database_name]
        _storage_mode = "mongodb"
    except Exception:
        client = None
        database = _InMemoryDatabase()
        _storage_mode = "in-memory"


def get_database():
    return database


def get_storage_mode() -> str:
    return _storage_mode


def check_database_connection() -> bool:
    if client is None:
        return True
    try:
        client.admin.command("ping")
        return True
    except Exception:
        return False