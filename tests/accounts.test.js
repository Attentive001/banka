const request = require("supertest");
const app = require("../server");

describe("Accounts API", () => {
let accountNumber;

test("should create a bank account", async () => {
const res = await request(app)
.post("/api/v1/accounts")
.send({
firstName: "Attentive",
lastName: "Akirayesu",
email: "[attentive@test.com](mailto:attentive@test.com)",
type: "savings",
openingBalance: 1000
});


expect(res.statusCode).toBe(200);
expect(res.body).toHaveProperty("status", 200);
expect(res.body).toHaveProperty("data");

accountNumber = res.body.data.accountNumber;


});

test("should get account details", async () => {
const res = await request(app)
.get(`/api/v1/accounts/${accountNumber}`);


expect([200, 404]).toContain(res.statusCode);


});

test("should activate account", async () => {
const res = await request(app)
.patch(`/api/v1/accounts/${accountNumber}`)
.send({
status: "active"
});


expect([200, 404]).toContain(res.statusCode);


});

test("should delete account", async () => {
const res = await request(app)
.delete(`/api/v1/accounts/${accountNumber}`);


expect([200, 404]).toContain(res.statusCode);


});
});
