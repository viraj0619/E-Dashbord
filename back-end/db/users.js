// ===============================
// IMPORT MONGOOSE
// ===============================

const mongoose = require("mongoose");

// ===============================
// USER SCHEMA
// ===============================

// This schema defines how user data will be stored in MongoDB

const userSchema = new mongoose.Schema(
  {
    // User Name
    name: {
      type: String, // data type
      required: true, // field required
      trim: true, // removes extra spaces
    },

    // User Email
    email: {
      type: String,
      required: true,
      unique: true, // prevents duplicate emails
      trim: true,
    },

    // User Password
    password: {
      type: String,
      required: true,

      // SECURITY:
      // password will NOT be returned in normal queries
      // example: User.find()
      select: false,
    },
  },
  {
    // Automatically adds:
    // createdAt
    // updatedAt
    timestamps: true,
  },
);

// ===============================
// EXPORT MODEL
// ===============================

// "users" = MongoDB collection name

module.exports = mongoose.model("users", userSchema);
