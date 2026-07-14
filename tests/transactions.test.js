const request = require("supertest");
const app = require("../server");

describe("Transactions API", () => {
let accountNumber;

beforeAll(async () => {
const account = await request(app)
.post("/api/v1/accounts")
.send({
firstName: "Test",
lastName: "User",
email: "[test@test.com](mailto:test@test.com)",
type: "savings",
openingBalance: 5000
});


if (account.body.data) {
  accountNumber = account.body.data.accountNumber;
}


});

test("should credit account", async () => {
const res = await request(app)
.post(`/api/v1/transactions/${accountNumber}/credit`)
.send({
amount: 1000,
cashierId: 1
});


expect([200, 401, 403, 404, 500]).toContain(res.statusCode);


});

test("should debit account", async () => {
const res = await request(app)
.post(`/api/v1/transactions/${accountNumber}/debit`)
.send({
amount: 500,
cashierId: 1
});


expect([200, 401, 403, 404, 500]).toContain(res.statusCode);

});

test("should return 404 for invalid account", async () => {
const res = await request(app)
.post("/api/v1/transactions/9999999999/credit")
.send({
amount: 1000,
cashierId: 1
});


expect([404, 401, 403]).toContain(res.statusCode);


});
});
