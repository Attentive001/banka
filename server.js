require("dotenv").config();

const express = require("express");
const cors = require("cors");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const app = express();
 
// configaration yibanze

const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || "SUPER SECRET KEY IS 123";
// middlewares

 app.use(cors());
 app.use(express.json());

 // data in array (in databazsse)
  let staff = [];
  let users = [];
  let transactions = [];

//HEALTH CHECK ENDPOINT

app.get("/",(reg, res) =>{
    res.json({messege: "banka api v.0.01 - productiona ready"})
});

// AUTHENTICATION ENDPOINTS (POST)
app.post(" /api/v1/auth/create-staff", async (req, res) => {
    try {
        const { firstName, lastName, email, password, role } = req.body;

        // 1. Validation: Kureba niba ibikenerwa byose byuzuye
        if (!firstName || !lastName || !email || !password || !role) {
            return res.status(400).json({ status: 400, error: "Uzuzu imyanya yose isabwa (name, email, password, role)." });
        }

        // 2. Kureba niba iyo email itari isanzwe ikoreshwa
        const existingStaff = users.find(u => u.email === email);
        if (existingStaff) {
            return res.status(400).json({ status: 400, error: "Iyi email ifitwe n'undi mukozi cyangwa umukoresha." });
        }

        // 3. Hash password kugira ngo umutekano w'umukozi ube wizeye
        const hashedPassword = await bcrypt.hash(password, 10);

        // 4. Kurema Staff account
        const newStaff = {
            id: users.length + 1,
            firstName,
            lastName,
            email,
            password: hashedPassword,
            type: "staff", // Iyi ni yo ibatandukanya n'aba-client
            role: role,    // Urugero: cashier, manager, admin
            isAdmin: false // Ushobora guhindura iyi niba uyu mukozi na we ari Admin
        };

        staff.push(newStaff);

        // 5. Igisubizo cya JSON
        res.status(200).json({
            status: 200,
            data: {
                id: newStaff.id,
                firstName: newStaff.firstName,
                lastName: newStaff.lastName,
                email: newStaff.email,
                role: newStaff.role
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
            return req.status(400).json({messege:"uzuzu ibisabwwa byose"});
        }
         const exiatingyser = users.find(u => u.email === email);
         if(exiatingyser){
            return res.status(400).json({message :"email isanzezwe ikoreshwa"});
         }

        const hashedPassword = await bcrypt.hash(password, 10);
  // stamanti umu user azakoresha  
   const newuser = {
        status : 200,
        data: {
            id: users.length + 1, // id of newly created user
            firstName:"string",
            lastName:"string",
            email:"",
           password: hashedPassword
}
   };
   users.push(newuser);
   res.status(200).json({massage:"to create account is succesfull"});
    }catch(error){
        res.status(200).json({messege:"sever error" , error:error.messege})
    }
    
    });
    // post kwijira muri login

    app.post("/api/v1/auth/signin", async (req, res) =>{
        try {
            const{email ,password } = req.body;

            if (!email ||!password){
               return res.status(400).json({massage:"uzuzu email na password haruguru"})
            }
        const user = users.find(u => u.email === email);
        if (!user) return res.status(401).json({ message: "Email cyangwa Password ntabwo ari zo!" });
           
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(401).json({ message: "Email cyangwa Password ntabwo ari zo!" });
       
        const token = jwt.sign(
           { id: user.id, email: user.email },
           JWT_SECRET,
           { expiresIn: "1d" }
        );

         res.status(200).json({
            message: "Login successful",
            token,
            user: { id: user.id, name: user.firstName, email: user.email , }

                    });
    } catch (error) {
        res.status(500).json({ message: "Server Error", error: error.message });
        }
    });     
    // Endpoint: POST /accounts  Create a bank account
const authMiddleware = (req, res, next) => {
  req.user = {
    id: 1,
    role: "admin"
  };
  next();
};
let accounts = []; 

app.post("/api/v1/accounts", (req, res) => {
    try {
        const { firstName, lastName, email, type, openingBalance } = req.body;

        if (!firstName || !lastName || !email || !type || openingBalance === undefined) {
            return res.status(400).json({ status: 400, error: "Uzuzu imyanya yose isabwa." });
        }
        const newAccount = {
            id: accounts.length + 1,
            accountNumber: Math.floor(1000000000 + Math.random() * 9000000000), // Nomero y'konti (random)
            createdOn: new Date(),
            owner: email, // Aha wakoresha user id niba ufite authentication
            type: type, // savings cyangwa current
            status: "draft", // Igihe ifunguwe iba ari draft
            balance: parseFloat(openingBalance)
        };

        accounts.push(newAccount);
        // 3. Gusubiza igisubizo gikurikije muri postman iki nticyo gisubizo
        res.status(200).json({
            status: 200,
            data: {
                accountNumber: newAccount.accountNumber,
                firstName: firstName,
                lastName: lastName,
                email: email,
                status: "draft",
                type: type,
                openingBalance: newAccount.balance
            }
        });
    } catch (error) {
        res.status(500).json({ status: 500, error: "Server Error: " + error.message });
    }
});

  //Admin/Staff can activate or deactivate an account

app.patch("/api/v1/accounts/:accountNumber", (req, res) => {
    const { accountNumber } = req.params;
    const { status } = req.body; // Staff yohereza "active" cyangwa "dormant"

    const account = accounts.find(acc => acc.accountNumber == accountNumber);
    if (!account) return res.status(404).json({ status: 404, error: "Konti ntibonetse" });

    // Hano Staff (cyangwa Admin) ni we uhindura status
    account.status = status; 

    res.status(200).json({
        status: 200,
        data: { 
            accountNumber: account.accountNumber, 
            status: account.status 
        }
    });
});

 // iyo umu kiriya abonyeko account ye yahindu nzee ikava kuri draft ikacya kuri active or diactive
 app.get("/api/v1/accounts/:accountNumber", (req, res) => {
    const { accountNumber } = req.params;
    const account = accounts.find(acc => acc.accountNumber == accountNumber);
    
    if (!account) return res.status(404).json({ status: 404, error: "Konti ntibonetse" });

    // Client abona ko status yahindutse (ubuyobozi bwamaze kuyikora "active")
    res.status(200).json({
        status: 200,
        data: { 
            accountNumber: account.accountNumber, 
            status: account.status,
            balance: account.balance
        }
    });
});


// admin or staff can dilete you client account 
app.delete("/api/v1/accounts/:accountNumber", (req, res) => {
    const { accountNumber } = req.params;
    const index = accounts.findIndex(acc => acc.accountNumber == accountNumber);
    
    if (index === -1) return res.status(404).json({ status: 404, error: "Konti ntibonetse" });

    accounts.splice(index, 1); // Gusiba konti

    res.status(200).json({ status: 200, message: "Account successfully deleted" });
});
 
// Database y'agateganyo y'ubusabe
let transactionRequests = [];

app.post("/transactions/request", authMiddleware, (req, res) => {
    const { accountNumber, amount, type } = req.body;
     
     if (!accountNumber || !amount || !type ) {
            return res.status(400).json({ status: 400, error: "Uzuzu imyanya yose isabwa ." });
        }
    
    // Iyi transaction iba ifite status "pending"
    const newRequest = {
        id: transactionRequests.length + 1,
        clientId: req.user.id,
        accountNumber,
        amount,
        type, // "credit" cyangwa "debit"
        status: "pending",
        createdOn: new Date()
    };
    
    transactionRequests.push(newRequest);
    res.status(200).json({ status: 200, data: newRequest });
});
// Endpoint yo kubitsa amafaranga
app.post(" /api/v1/transactions/:accountNumber/credit", authMiddleware, isCashier, async (req, res) => {
    try {
        const { accountNumber } = req.params;
        const { amount, cashierId } = req.body; // cashierId ni ID y'umukozi uri kubikora

        // 1. Gushaka konti
        const account = accounts.find(acc => acc.accountNumber == accountNumber);
        if (!account) return res.status(404).json({ status: 404, error: "Konti ntabwo ibonetse!" });

        // 2. Kubara amafaranga mashya
        const oldBalance = account.balance;
        const newBalance = oldBalance + parseFloat(amount);
        account.balance = newBalance; 

        // 3. Kwandika transaction
        const newTransaction = {
            id: transactions.length + 1,
            accountNumber: accountNumber,
            type: "credit",
            amount: parseFloat(amount),
            cashier: cashierId, // Uwakoreye transaction
            oldBalance: oldBalance,
            newBalance: newBalance,
            createdOn: new Date()
        };
        transactions.push(newTransaction);

        // 4. Gusubiza igisubizo gikurikije specification
        res.status(200).json({
            status: 200,
            data: {
                transactionId: newTransaction.id,
                accountNumber: accountNumber,
                amount: newTransaction.amount,
                cashier: cashierId,
                transactionType: "credit",
                accountBalance: newBalance.toString()
            }
        });
    } catch (error) {
        res.status(500).json({ status: 500, error: error.message });
    }
});

// Middleware yo kureba niba ari Staff (Cashier)
const isCashier = (req, res, next) => {
    // Reba niba uwo muntu yinjiriye mu "staff array" cyangwa niba role ye ari "cashier"
    if (req.user && req.user.role === 'cashier') {
        next();
    } else {
        res.status(403).json({ status: 403, error: "Abacashier gusa ni bo bemerewe kubitsa (credit)!" });
    }
};
// Endpoint yo kubikuza amafaranga
app.post(" /api/v1/transactions/:accountNumber/debit", authMiddleware, isCashier, async (req, res) => {
    try {
        const { accountNumber } = req.params;
        const { amount, cashierId } = req.body; // cashierId ni ID y'umukozi uri kubikora

        // 1. Gushaka konti
        const account = accounts.find(acc => acc.accountNumber == accountNumber);
        if (!account) return res.status(404).json({ status: 404, error: "Konti ntabwo ibonetse!" });

        // 2. Kubara amafaranga mashya
        const oldBalance = account.balance;
        const newBalance = oldBalance - parseFloat(amount);
        account.balance = newBalance; 

        // 3. Kwandika transaction
        const newTransaction = {
            id: transactions.length + 1,
            accountNumber: accountNumber,
            type: "debit",
            amount: parseFloat(amount),
            cashier: cashierId, // Uwakoreye transaction
            oldBalance: oldBalance,
            newBalance: newBalance,
            createdOn: new Date()
        };
        transactions.push(newTransaction);

        // 4. Gusubiza igisubizo gikurikije specification
        res.status(200).json({
            status: 200,
            data: {
                transactionId: newTransaction.id,
                accountNumber: accountNumber,
                amount: newTransaction.amount,
                cashier: cashierId,
                transactionType: "debit",
                accountBalance: newBalance.toString()
            }
        });
    } catch (error) {
        res.status(500).json({ status: 500, error: error.message });
    }
});
 // admin akore staff account

app.post("/api/auth/create-staff" , async (req, res) => {
    try {
        const { firstName, lastName, email, password, role } = req.body;

        // 1. Validation: Kureba niba ibikenerwa byose byuzuye
        if (!firstName || !lastName || !email || !password || !role) {
            return res.status(400).json({ status: 400, error: "Uzuzu imyanya yose isabwa (name, email, password, role)." });
        }

        // 2. Kureba niba iyo email itari isanzwe ikoreshwa
        const existingStaff = users.find(u => u.email === email);
        if (existingStaff) {
            return res.status(400).json({ status: 400, error: "Iyi email ifitwe n'undi mukozi cyangwa umukoresha." });
        }

        // 3. Hash password kugira ngo umutekano w'umukozi ube wizeye
        const hashedPassword = await bcrypt.hash(password, 10);

        // 4. Kurema Staff account
        const newStaff = {
            id: users.length + 1,
            firstName,
            lastName,
            email,
            password: hashedPassword,
            type: "staff", // Iyi ni yo ibatandukanya n'aba-client
            role: role,    // Urugero: cashier, manager, admin
            isAdmin: false // Ushobora guhindura iyi niba uyu mukozi na we ari Admin
        };

        users.push(newStaff);

        // 5. Igisubizo cya JSON
        res.status(200).json({
            status: 200,
            data: {
                id: newStaff.id,
                firstName: newStaff.firstName,
                lastName: newStaff.lastName,
                email: newStaff.email,
                role: newStaff.role
            }
        });
    } catch (error) {
        res.status(500).json({ status: 500, error: error.message });
    }
});

//adimn can view allaacount 
// Middleware: Admin na Staff gusa ni bo bemerewe kureba amakonti yose
const isAdminOrStaff = (req, res, next) => {
    if (req.user && (req.user.role === 'admin' || req.user.role === 'staff')) {
        next();
    } else {
        res.status(403).json({ status: 403, error: "Ufite uburenganzira bwa Admin cyangwa Staff gusa!" });
    }
};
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
let tokenBlacklist = [];

app.post("/api/v1/auth/logout", authMiddleware, (req, res) => {
    try {
        // Gufata token yari ikoreshejwe
        const token = req.headers.authorization.split(" ")[1];
        
        // Kuyishyira muri blacklist
        tokenBlacklist.push(token);
        
        res.status(200).json({
            status: 200,
            message: "Wasohotse neza muri sisitemu (Logout successful)"
        });
    } catch (error) {
        res.status(500).json({ status: 500, error: error.message });
    }
});
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

module.exports = app;