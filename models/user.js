const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    lastSeen: {
      type: Date,
      default: null,
    },

    email: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },
    avatar: { type: String, default: "" }, // optional profile image
  },
  { timestamps: true },
);

module.exports = mongoose.model("User", UserSchema);
