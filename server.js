require("dotenv").config();

const express = require("express");
const cors = require("cors");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const pool = require('./db');

const app = express();
module.exports = app;

// configaration yibanze
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || "SUPER SECRET KEY IS 123";

// middlewares
 app.use(cors());
 app.use(express.json());

//HEALTH CHECK ENDPOINT
app.get("/",(reg, res) =>{
    res.json({messege: "banka api v.0.01 - productiona ready"})
});
const swaggerUi = require('swagger-ui-express');
const swaggerDocument = require('./swagger.json');

// Ahantu hose hakorerwa routing ushyiraho na iyi:
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// AUTHENTICATION ENDPOINTS (POST)
// admin akore staff account
app.post("/api/v1/auth/create-staff", async (req, res) => {
    try {
        const { firstName, lastName, email, password, role } = req.body;

        // 1. Validation: Kureba niba ibikenerwa byose byuzuye
        if (!firstName || !lastName || !email || !password || !role) {
            return res.status(400).json({ status: 400, error: "Uzuzu imyanya yose isabwa (name, email, password, role)." });
        }

        // 2. Kureba niba iyo email itari isanzwe ikoreshwa
        const existingUser = await pool.query("SELECT * FROM users WHERE email = $1", [email]);
        if (existingUser.rows.length > 0) {
            return res.status(400).json({ status: 400, error: "Iyi email ifitwe n'undi mukozi cyangwa umukoresha." });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        
        const newStaff = await pool.query(
            "INSERT INTO users (firstname, lastname, email, password, type, role, is_admin) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *",
            [firstName, lastName, email, hashedPassword, 'staff', role, false]
        );

        const user = newStaff.rows[0];
        res.status(200).json({
            status: 200,
            data: {
                id: user.id,
                firstName: user.firstname,
                lastName: user.lastname,
                email: user.email,
                role: user.role,
                staffId: user.id
            }
        });
    } catch (error) {
        res.status(500).json({ status: 500, error: "Server Error: " + error.message });
    }
});

//sign up API ENDPOINT  

app.post("/api/v1/auth/signup", async (req, res) => {
    try{
        const{firstName, email ,password } = req.body;
        
        if (!firstName || !email|| !password) {
            return res.status(400).json({messege:"uzuzu ibisabwwa byose"});
        }
         const userCheck = await pool.query("SELECT * FROM users WHERE email = $1", [email]);
        if (userCheck.rows.length > 0) {
            return res.status(400).json({ message: "Email isanzwe ikoreshwa" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
  // stamanti umu user azakoresha  
   const newUser = await pool.query(
            "INSERT INTO users (firstname, email, password, type, role) VALUES ($1, $2, $3, $4, $5) RETURNING *",
            [firstName, email, hashedPassword, 'client', 'client']
        );

        res.status(200).json({ 
            message: "To create account is successful",
            data: newUser.rows[0]
        });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
});
    // post kwijira muri login

  app.post("/api/v1/auth/signin", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: "Uzuzuza email na password" });
        }

        const userResult = await pool.query("SELECT * FROM users WHERE email = $1", [email]);
        if (userResult.rows.length === 0) {
            return res.status(401).json({ message: "Email ntabwo ari yo!" });
        }

        const user = userResult.rows[0];
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ message: "Password ntabwo ari yo!" });
        }

        // Hano ni ho nyamukuru: Shyiramo role na type biturutse muri Database
        const token = jwt.sign(
            { 
                id: user.id, 
                email: user.email, 
                role: user.role || user.type, // Bituma ifata role cyangwa type y'umuntu nyayo
                type: user.type 
            },
            JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.status(200).json({
            message: "Login successful",
            token,
            user: { 
                id: user.id, 
                name: user.firstname, 
                email: user.email, 
                type: user.type,
                role: user.role 
            }
        });
    } catch (error) {
        res.status(500).json({ message: "Server Error", error: error.message });
    }
});
// ================= MIDDLEWARES =================
    
const authMiddleware = (req,res,next)=>{
 const authHeader = req.headers.authorization;
 if(!authHeader){
   return res.status(401).json({
     error:"Token missing"
   });
 }
 const token = authHeader.split(" ")[1];
 try{
   const decoded = jwt.verify(token, JWT_SECRET);
   req.user = decoded;
   next();
 }catch(error){
   return res.status(401).json({
     error:"Invalid token"
   });
 }
};

const isStaff = (req, res, next) => {
    if (req.user && req.user.role === "staff") {
        next();
    } else {
        res.status(403).json({ status: 403, error: "Abastaff gusa ni bo bemerewe!" });
    }
};

const isAdminOrStaff = (req, res, next) => {
    if (req.user && (req.user.role === 'admin' || req.user.role === 'staff')) {
        next();
    } else {
        res.status(403).json({ status: 403, error: "Ufite uburenganzira bwa Admin cyangwa Staff gusa!" });
    }
};

// Endpoint: POST /accounts  Create a bank account
// 1. Create a bank account
app.post("/api/v1/accounts", async (req, res) => {
    try {
        const { firstName, lastName, email, type, openingBalance } = req.body;

        if (!firstName || !lastName || !email || !type || openingBalance === undefined) {
            return res.status(400).json({ status: 400, error: "Uzuzuza imyanya yose isabwa." });
        }

        const userCheck = await pool.query("SELECT * FROM users WHERE email = $1", [email]);
        if (userCheck.rows.length === 0) {
            return res.status(404).json({ status: 404, error: "Ntabwo uboneka muri system. Banza ukore signup." });
        }

        const userAccounts = await pool.query("SELECT * FROM accounts WHERE owner_email = $1", [email]);
        if (userAccounts.rows.length >= 2) {
            return res.status(400).json({ status: 400, error: "User ashobora kugira accounts 2 gusa." });
        }

        const accountNumber = Math.floor(1000000000 + Math.random() * 9000000000);

        const newAccount = await pool.query(
            "INSERT INTO accounts (account_number, owner_email, type, status, balance) VALUES ($1, $2, $3, $4, $5) RETURNING *",
            [accountNumber, email, type, 'draft', parseFloat(openingBalance)]
        );

        res.status(200).json({
            status: 200,
            data: {
                accountNumber: newAccount.rows[0].account_number,
                firstName: firstName,
                lastName: lastName,
                email: email,
                status: newAccount.rows[0].status,
                type: newAccount.rows[0].type,
                openingBalance: newAccount.rows[0].balance
            }
        });
    } catch (error) {
        res.status(500).json({ status: 500, error: "Server Error: " + error.message });
    }
});

//Admin/Staff can activate or deactivate an account
app.patch("/api/v1/accounts/:accountNumber", async (req, res) => {
    try {
        const { accountNumber } = req.params;
        const { status } = req.body;

        const updateAcc = await pool.query(
            "UPDATE accounts SET status = $1 WHERE account_number = $2 RETURNING *",
            [status, accountNumber]
        );

        if (updateAcc.rows.length === 0) {
            return res.status(404).json({ status: 404, error: "Konti ntibonetse" });
        }

        res.status(200).json({
            status: 200,
            data: {
                accountNumber: updateAcc.rows[0].account_number,
                status: updateAcc.rows[0].status
            }
        });
    } catch (error) {
        res.status(500).json({ status: 500, error: error.message });
    }
});
// admin or staff can dilete you client account 
app.delete("/api/v1/accounts/:accountNumber", async (req, res) => {
    try {
        const { accountNumber } = req.params;
        const deleteAcc = await pool.query("DELETE FROM accounts WHERE account_number = $1 RETURNING *", [accountNumber]);

        if (deleteAcc.rows.length === 0) {
            return res.status(404).json({ status: 404, error: "Konti ntibonetse" });
        }

        res.status(200).json({ status: 200, message: "Account successfully deleted" });
    } catch (error) {
        res.status(500).json({ status: 500, error: error.message });
    }
});
app.post("/api/v1/transactions/request", authMiddleware, async (req, res) => {
    try {
        const { accountNumber, amount, type } = req.body;
         
        if (!accountNumber || !amount || !type) {
            return res.status(400).json({ status: 400, error: "Uzuzuza imyanya yose isabwa." });
        }
    
        // Bika ubusabe muri database ya transaction_requests
        const newRequest = await pool.query(
            "INSERT INTO transaction_requests (client_id, account_number, amount, type, status) VALUES ($1, $2, $3, $4, $5) RETURNING *",
            [req.user.id, accountNumber, parseFloat(amount), type, 'pending']
        );
        
        res.status(200).json({ 
            status: 200, 
            data: {
                id: newRequest.rows[0].id,
                clientId: newRequest.rows[0].client_id,
                accountNumber: newRequest.rows[0].account_number,
                amount: newRequest.rows[0].amount,
                type: newRequest.rows[0].type,
                status: newRequest.rows[0].status,
                createdOn: newRequest.rows[0].created_on
            } 
        });
    } catch (error) {
        res.status(500).json({ status: 500, error: error.message });
    }
});
// Endpoint yo kubitsa amafaranga
// 1. Credit (Kubitsa)
app.post("/api/v1/transactions/:accountNumber/credit", authMiddleware, isStaff, async (req, res) => {
    try {
        const { accountNumber } = req.params;
        const { amount } = req.body;
        const staffId = req.user.id;

        const accResult = await pool.query("SELECT * FROM accounts WHERE account_number = $1", [accountNumber]);
        if (accResult.rows.length === 0) {
            return res.status(404).json({ status: 404, error: "Konti ntabwo ibonetse!" });
        }

        const account = accResult.rows[0];
        if (account.status !== "active") {
            return res.status(400).json({ status: 400, error: "Account is not active." });
        }

        const oldBalance = parseFloat(account.balance);
        const newBalance = oldBalance + parseFloat(amount);

        // Update balance muri accounts table
        await pool.query("UPDATE accounts SET balance = $1 WHERE account_number = $2", [newBalance, accountNumber]);

        // Injiza transaction muri transactions table
        const newTr = await pool.query(
            "INSERT INTO transactions (account_number, type, amount, staff_id, old_balance, new_balance) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *",
            [accountNumber, 'credit', parseFloat(amount), staffId, oldBalance, newBalance]
        );

        res.status(200).json({
            status: 200,
            data: {
                transactionId: newTr.rows[0].id,
                accountNumber: accountNumber,
                amount: newTr.rows[0].amount,
                staff: staffId,
                transactionType: "credit",
                accountBalance: newBalance.toString()
            }
        });
    } catch (error) {
        res.status(500).json({ status: 500, error: error.message });
    }
});

// 2. Debit (Kubikuza)
app.post("/api/v1/transactions/:accountNumber/debit", authMiddleware, isStaff, async (req, res) => {
    try {
        const { accountNumber } = req.params;
        const { amount } = req.body;
        const staffId = req.user.id;

        const accResult = await pool.query("SELECT * FROM accounts WHERE account_number = $1", [accountNumber]);
        if (accResult.rows.length === 0) {
            return res.status(404).json({ status: 404, error: "Konti ntabwo ibonetse!" });
        }

        const account = accResult.rows[0];
        if (account.status !== "active") {
            return res.status(400).json({ status: 400, error: "Account is not active." });
        }

        const oldBalance = parseFloat(account.balance);
        if (parseFloat(amount) > oldBalance) {
            return res.status(400).json({ status: 400, error: "Amafaranga ari kuri konti ntabwo ahagije" });
        }

        const newBalance = oldBalance - parseFloat(amount);

        await pool.query("UPDATE accounts SET balance = $1 WHERE account_number = $2", [newBalance, accountNumber]);

        const newTr = await pool.query(
            "INSERT INTO transactions (account_number, type, amount, staff_id, old_balance, new_balance) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *",
            [accountNumber, 'debit', parseFloat(amount), staffId, oldBalance, newBalance]
        );

        res.status(200).json({
            status: 200,
            data: {
                transactionId: newTr.rows[0].id,
                accountNumber: accountNumber,
                amount: newTr.rows[0].amount,
                staffId: staffId,
                transactionType: "debit",
                accountBalance: newBalance.toString()
            }
        });
    } catch (error) {
        res.status(500).json({ status: 500, error: error.message });
    }
});
 
//adimn can view allaacount 
// Middleware: Admin na Staff gusa ni bo bemerewe kureba amakonti yose

app.get("/api/v1/accounts", authMiddleware, isAdminOrStaff, (req, res) => {
    try {
        const { status, search } = req.query; // Gufasha muri filtering/search
        let filteredAccounts = accounts;

        // Filtering: Niba bashaka kureba amakonti afite status runaka (urugero: ?status=active)
        if (status) {
            filteredAccounts = filteredAccounts.filter(acc => acc.status === status);
        }

        // Search: Gushakisha ku namba y'konti
        if (search) {
            filteredAccounts = filteredAccounts.filter(acc => 
                acc.accountNumber.toString().includes(search)
            );
        }

        res.status(200).json({
            status: 200,
            data: filteredAccounts
        });
    } catch (error) {
        res.status(500).json({ status: 500, error: error.message });
    }
});
app.get("/api/v1/accounts/:accountNumber", authMiddleware, isAdminOrStaff, (req, res) => {
    try {
        const { accountNumber } = req.params;

        // 1. Gushaka konti
        const account = accounts.find(acc => acc.accountNumber == accountNumber);
        if (!account) return res.status(404).json({ status: 404, error: "Konti ntabwo ibonetse!" });

        // 2. Gushaka amateka y'ibikorwa by'iyi konti (Recent transactions)
        const accountTransactions = transactions.filter(tr => tr.accountNumber == accountNumber);

        // 3. Gusubiza igisubizo gikurikije specification
        res.status(200).json({
            status: 200,
            data: {
                account: account,
                transactions: accountTransactions // Amateka y'ibyakozwe
            }
        });
    } catch (error) {
        res.status(500).json({ status: 500, error: error.message });
    }
});
// Database y'agateganyo y'ama-token yateshejwe agaciro

app.post("/api/v1/auth/logout", authMiddleware, async (req, res) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader) {
            return res.status(400).json({ status: 400, error: "Token ntabwo ibonetse" });
        }
        
        const token = authHeader.split(" ")[1];
        
        // Bika token muri database ya token_blacklist
        await pool.query("INSERT INTO token_blacklist (token) VALUES ($1)", [token]);
        
        res.status(200).json({
            status: 200,
            message: "Wasohotse neza muri sisitemu (Logout successful)"
        });
    }catch(error) {
        res.status(500).json({ status: 500, error: error.message });
    }
});
app.get("/test", (req, res) => {
    res.json({ message: "Route irakora" });
});
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}
