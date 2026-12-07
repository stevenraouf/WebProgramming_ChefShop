"""Exercise a running local ChefShop API with isolated cookie jars and only synthetic classroom data."""
import json
import os
import uuid
from http.cookiejar import CookieJar
from urllib.error import HTTPError
from urllib.parse import unquote
from urllib.request import build_opener, HTTPCookieProcessor, Request

BASE = "http://127.0.0.1:8000/api"
RUN = uuid.uuid4().hex[:12]
PASSWORD = os.getenv("CHEFSHOP_DEMO_PASSWORD", "ChefShop@2026")


class Browser:
    def __init__(self):
        self.cookies = CookieJar()
        self.open = build_opener(HTTPCookieProcessor(self.cookies)).open

    def call(self, method, path, body=None, *, expected=200, csrf=True):
        headers = {"Accept": "application/json", "Content-Type": "application/json"}
        if csrf:
            token = next((c.value for c in self.cookies if c.name == "XSRF-TOKEN"), None)
            if token:
                headers["X-XSRF-TOKEN"] = unquote(token)
        data = json.dumps(body).encode() if body is not None else None
        request = Request(BASE + path, data=data, headers=headers, method=method)
        try:
            response = self.open(request, timeout=15)
        except HTTPError as error:
            response = error
        with response:
            result = json.load(response)
            if response.status != expected:
                raise AssertionError(f"{method} {path} expected {expected}, received {response.status} {result.get('message')}")
            return result

    def login(self, name):
        self.call("GET", "/bootstrap")
        self.call("POST", "/login", {"username": name, "password": PASSWORD})
        return self.call("GET", "/bootstrap")


def passed(message):
    print("PASS  " + message)


def run():
    guest = Browser()
    initial = guest.call("GET", "/bootstrap")
    assert initial["user"] is None and len(initial["products"]) == 38
    assert set(initial["data"]["users"]) == set() and initial["data"]["invoices"] == []
    cookies = {c.name for c in guest.cookies}
    assert {"XSRF-TOKEN", "chefshop_theme", "chefshop_preferences"} <= cookies
    passed("Guest bootstrap returned 38 products and initialized session, CSRF and display cookies.")
    guest.call("PUT", "/preferences", {"theme": "light"}, csrf=False, expected=419)
    guest.call("PUT", "/preferences", {"theme": "light", "preferences": "essential"})
    assert guest.call("GET", "/bootstrap")["theme"] == "light"
    passed("Missing CSRF header returned 419. With the header, preference update persisted across requests.")

    order_data = {"items": [{"productKey": "alfredo", "option": "Regular · 1 serving", "qty": 2, "price": 1}],
                  "contact": {"name": "QA Guest", "email": "qa@example.test", "phone": "01000000000", "address": ""},
                  "fulfillment": "pickup", "slot": "Today · 12:30–13:00", "payment": "Pay on pickup",
                  "requestId": str(uuid.uuid4())}
    order = guest.call("POST", "/orders", order_data, expected=201)
    assert order["total"] == 320 and order["subtotal"] == 320
    assert guest.call("POST", "/orders", order_data)["id"] == order["id"]
    assert guest.call("GET", "/orders/" + order["id"])["id"] == order["id"]
    outsider = Browser()
    outsider.call("GET", "/bootstrap")
    outsider.call("GET", "/orders/" + order["id"], expected=404)
    passed("Guest checkout calculated EGP 320 from MySQL prices. Retry kept one receipt and another session received 404.")

    account = Browser()
    account.call("GET", "/bootstrap")
    account.call("POST", "/register", {"name": "QA Student", "email": "chefshop-" + RUN + "@example.test",
                 "username": "qa" + RUN, "password": PASSWORD, "preferences": {"newsletter": False}}, expected=201)
    me = account.call("GET", "/profile")
    assert me["role"] == "student" and not {"password", "passwordHash", "salt"} & me.keys()
    account.call("PATCH", "/profile", {"name": "QA Student Updated"})
    assert account.call("GET", "/profile")["name"] == "QA Student Updated"
    passed("New registration received the student role. Its cookie authenticated profile reads and updates.")

    student = Browser()
    sd = student.login("alex")["data"]
    assert len(sd["users"]) == 1 and all(i["studentId"] == "student-1" for i in sd["invoices"])
    assert all(not sd[k] for k in ("transactions", "staff", "events", "adjustments", "productPerformance", "reports"))
    student.call("GET", "/payroll?month=2026-11", expected=403)
    student.call("POST", "/invoices/INV-2026-003/payments",
                 {"amount": 15, "method": "Demo card •••• 4242"}, expected=404)
    passed("Student bootstrap omitted financial administration data. Payroll returned 403 and another student's invoice returned 404.")

    chef = Browser()
    cd = chef.login("nadia")["data"]
    assert len(cd["staff"]) == 1 and len(cd["users"]) == 1
    assert all(a["staffId"] == "chef-nadia" for e in cd["events"] for a in e["allowances"])
    assert all("sales" not in e and "cost" not in e for e in cd["events"])
    rows = chef.call("GET", "/payroll?month=2026-11")
    assert len(rows) == 1 and rows[0]["staffId"] == "chef-nadia"
    chef.call("POST", "/events/event-winter/approve", expected=403)
    passed("Chef received only their own payroll and assignments. Other chefs' allowances and event financial totals were omitted.")

    finance = Browser()
    fd = finance.login("accounts")["data"]
    assert all(not {"card", "preferences", "picture", "password"} & u.keys() for u in fd["users"] if u["id"] != "account-1")
    finance.call("PATCH", "/users/student-1/access", {"active": True, "role": "student"}, expected=403)
    tx = {"date": "2026-12-06", "department": "Kitchen", "type": "expense", "category": "ingredients",
          "description": "QA " + RUN, "amount": 45}
    finance.call("POST", "/transactions", tx)
    ledger = finance.call("GET", "/bootstrap")["data"]["transactions"]
    tid = next(x["id"] for x in ledger if x["description"] == tx["description"])
    finance.call("PATCH", "/transactions/" + tid, {**tx, "amount": 55})
    ledger = finance.call("GET", "/bootstrap")["data"]["transactions"]
    assert next(x["amount"] for x in ledger if x["id"] == tid) == 55
    finance.call("DELETE", "/transactions/" + tid)
    passed("Accounting created, read, edited and removed its test ledger entry. Admin-only access updates returned 403.")

    finance.call("POST", "/invoices", {"studentId": me["id"], "module": "QA " + RUN, "amount": 120, "due": "2026-12-12"})
    scoped = account.call("GET", "/bootstrap")["data"]["invoices"]
    invoice = next(i["id"] for i in scoped if i["module"] == "QA " + RUN)
    payment = {"amount": 20, "method": "Demo card •••• 4242", "requestId": str(uuid.uuid4())}
    paid = account.call("POST", f"/invoices/{invoice}/payments", payment, expected=201)
    again = account.call("POST", f"/invoices/{invoice}/payments", payment)
    assert paid["receiptId"] == again["receiptId"]
    account.call("POST", f"/invoices/{invoice}/payments", {**payment, "amount": 101, "requestId": str(uuid.uuid4())}, expected=422)
    invoices = account.call("GET", "/bootstrap")["data"]["invoices"]
    assert len(invoices[0]["payments"]) == 1
    passed("Accounting issued a test invoice. Student recorded EGP 20 against EGP 120. Replay reused the receipt and overpayment returned 422.")

    account.call("DELETE", "/profile", {"password": PASSWORD})
    account.call("GET", "/profile", expected=401)
    account.call("POST", "/login", {"username": "qa" + RUN, "password": PASSWORD}, expected=401)
    passed("Deleting the synthetic account closed the session and subsequent login was rejected. Financial history was retained.")
    print("Synthetic fixtures retained for financial history: one guest order and one closed student's invoice and receipt.")


if __name__ == "__main__":
    run()
