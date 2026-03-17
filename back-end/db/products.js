// ===============================
// IMPORT MONGOOSE
// ===============================

const mongoose = require("mongoose");

// ===============================
// PRODUCT SCHEMA
// ===============================

// This schema defines how product data
// will be stored inside MongoDB

const productSchema = new mongoose.Schema(
  {
    // Product Name
    name: {
      type: String, // data type
      required: true, // field is required
      trim: true, // removes extra spaces
    },

    // Product Price
    price: {
      type: String,
      required: true,
      trim: true,
    },

    // Product Category
    category: {
      type: String,
      required: true,
      trim: true,
    },

    // User ID (who created the product)
    userId: {
      type: String,
      required: true,
      trim: true,
    },

    // Company Name
    company: {
      type: String,
      required: true,
      trim: true,
    },
  },

  {
    // Automatically adds
    // createdAt and updatedAt fields

    timestamps: true,
  },
);

// ===============================
// EXPORT PRODUCT MODEL
// ===============================

// "products" = MongoDB collection name

module.exports = mongoose.model("products", productSchema);
