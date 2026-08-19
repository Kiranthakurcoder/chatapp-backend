const express = require("express");
const router = express.Router();
const isLogIn = require("../middleware/isLogIN");
const { getMessages, sendMessage,sendImageMessage,seens,editMessage,deleteMessage } = require("../controllers/MessageController");

router.post("/send", isLogIn, sendMessage);
router.get("/:userId", isLogIn, getMessages);
router.post("/seen/:userId",isLogIn,seens);
router.post("/edit/:id", isLogIn, editMessage);
router.delete("/delete/:id", isLogIn, deleteMessage);


const upload = require("../middleware/uploadMemory");

router.post(
  "/send-image",
  isLogIn,
  upload.single("image"),
  sendImageMessage
);


module.exports = router;
