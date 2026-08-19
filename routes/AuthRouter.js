const express = require("express");
const router = express.Router();
const isLogIn = require("../middleware/isLogIN");

const {
  register,
  login,
  logout,
  deleteAccount,
} = require("../controllers/Authcontroller");

router.post("/register", register);
router.post("/login", login);
router.delete("/delete-account", isLogIn, deleteAccount);
router.post("/logout", logout);

router.get("/me", isLogIn, (req, res) => {
  res.json({
    success: true,
    user: req.user, // { userid, email }
  });
});

module.exports = router;
