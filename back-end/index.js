// ===============================
// IMPORT REQUIRED PACKAGES
// ===============================

const express = require("express"); // Express framework for creating APIs
const cors = require("cors"); // Allows frontend (React) to access backend APIs
const bcrypt = require("bcrypt"); // Used to hash passwords before storing in DB

require("dotenv").config(); // SECURITY: load environment variables from .env

require("./db/config"); // MongoDB connection file

const User = require("./db/users"); // User model
const Product = require("./db/products"); // Product model

const jwt = require("jsonwebtoken"); // SECURITY: used for authentication token

// ===============================
// EXPRESS APP INITIALIZATION
// ===============================

const app = express();

// SECURITY: JWT secret key from environment variable
const jwtkey = process.env.JWT_SECRET || "ecom_secure_key";

// middleware
app.use(cors());
app.use(express.json()); // allows API to read JSON data

// =====================================================
// JWT VERIFY TOKEN MIDDLEWARE
// =====================================================

// SECURITY:
// This middleware protects private APIs.
// Only users with valid token can access protected routes.

function verifyToken(req, res, next) {
  // token is sent from frontend in header
  let token = req.headers["authorization"];

  if (token) {
    // token format = "Bearer tokenvalue"
    token = token.split(" ")[1];

    jwt.verify(token, jwtkey, (err, valid) => {
      if (err) {
        // invalid or expired token
        return res.status(401).send({ result: "Invalid Token" });
      } else {
        // token valid → continue request
        next();
      }
    });
  } else {
    // token missing
    res.status(403).send({ result: "Please add token with header" });
  }
}

// =====================================================
// TEST ROUTE
// =====================================================

// Used to check if server is running

app.get("/", (req, res) => {
  res.send("Server running...");
});

// =====================================================
// USER REGISTER API
// =====================================================

app.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // BASIC VALIDATION
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "All fields required",
      });
    }

    // CHECK IF USER ALREADY EXISTS
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "User already exists",
      });
    }

    // SECURITY:
    // Password is hashed before storing in database

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
      name,
      email,
      password: hashedPassword,
    });

    const savedUser = await user.save();

    // Convert mongoose object to normal object
    const responseUser = savedUser.toObject();

    // SECURITY:
    // remove password before sending response
    delete responseUser.password;

    // SECURITY:
    // generate JWT token after registration

    jwt.sign(
      { responseUser },
      jwtkey,
      { expiresIn: "2h" }, // token expires after 2 hours
      (err, token) => {
        if (err) {
          res.status(500).send("Token error");
        } else {
          res.status(201).json({
            success: true,
            user: responseUser,
            auth: token,
          });
        }
      },
    );
  } catch (error) {
    console.error("Register Error:", error);

    res.status(500).json({
      success: false,
      message: "Registration failed",
    });
  }
});

// =====================================================
// LOGIN API
// =====================================================

app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // VALIDATION
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password required",
      });
    }

    // Find user in DB
    const user = await User.findOne({ email }).select("+password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // SECURITY:
    // compare hashed password with entered password

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const responseUser = user.toObject();

    delete responseUser.password;

    // SECURITY:
    // generate token for authenticated user

    jwt.sign({ responseUser }, jwtkey, { expiresIn: "2h" }, (err, token) => {
      if (err) {
        res.status(500).send("Token error");
      } else {
        res.status(200).json({
          success: true,
          user: responseUser,
          auth: token,
        });
      }
    });
  } catch (error) {
    console.error("Login Error:", error);

    res.status(500).json({
      success: false,
      message: "Login failed",
    });
  }
});

// =====================================================
// ADD PRODUCT (PROTECTED API)
// =====================================================

// SECURITY:
// verifyToken middleware protects this route

app.post("/add-product", verifyToken, async (req, res) => {
  try {
    const product = new Product(req.body);

    const result = await product.save();

    res.send(result);
  } catch (error) {
    res.status(500).send({ result: "Error adding product" });
  }
});

// =====================================================
// GET ALL PRODUCTS
// =====================================================

app.get("/products", verifyToken, async (req, res) => {
  try {
    const products = await Product.find();

    if (products.length > 0) {
      res.send(products);
    } else {
      res.send({ result: "No products found" });
    }
  } catch (error) {
    res.status(500).send({ result: "Error fetching products" });
  }
});

// =====================================================
// DELETE PRODUCT
// =====================================================

app.delete("/product/:id", verifyToken, async (req, res) => {
  try {
    const result = await Product.deleteOne({ _id: req.params.id });

    res.send(result);
  } catch (error) {
    res.status(500).send({ result: "Delete failed" });
  }
});

// =====================================================
// GET SINGLE PRODUCT
// =====================================================

app.get("/product/:id", verifyToken, async (req, res) => {
  try {
    const result = await Product.findById(req.params.id);

    if (result) {
      res.send(result);
    } else {
      res.send({ result: "No record found" });
    }
  } catch (error) {
    res.status(500).send({ result: "Error fetching product" });
  }
});

// =====================================================
// UPDATE PRODUCT
// =====================================================

app.put("/product/:id", verifyToken, async (req, res) => {
  try {
    const result = await Product.updateOne(
      { _id: req.params.id },
      { $set: req.body },
    );

    res.send(result);
  } catch (error) {
    res.status(500).send({ result: "Update failed" });
  }
});

// =====================================================
// SEARCH PRODUCT
// =====================================================

app.get("/search/:key", verifyToken, async (req, res) => {
  try {
    const key = req.params.key;

    // SECURITY:
    // regex search with case-insensitive option

    const result = await Product.find({
      $or: [
        { name: { $regex: key, $options: "i" } },
        { company: { $regex: key, $options: "i" } },
        { category: { $regex: key, $options: "i" } },
        { price: { $regex: key, $options: "i" } },
      ],
    });

    res.send(result);
  } catch (error) {
    res.status(500).send({ result: "Search error" });
  }
});

// =====================================================
// START SERVER
// =====================================================

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
