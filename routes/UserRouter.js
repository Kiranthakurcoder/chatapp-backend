const express = require("express");
const router = express.Router();

const isLogIn = require("../middleware/isLogIN");
const upload = require("../middleware/uploadMemory");

const { uploadDp, getUsers,getdetails,showDp,lastSeens } = require("../controllers/UserController");

router.post("/upload-dp", isLogIn, upload.single("avatar"), uploadDp);
router.get("/me", isLogIn, showDp ) 
router.get("/list", isLogIn, getUsers);
router.get("/:id/last-seen", lastSeens);
router.get("/:id", getdetails);



module.exports = router;













// const express = require("express");
// const router = express.Router();

// const isLogIn = require("../middleware/isLogIN");
// const upload = require("../middleware/uploadMemory");

// // ⚠️ Make sure this path and file name match exactly
// const { uploadDp, getUsers, getDetails, showDp } = require("../controllers/UserController");

// // ✅ Routes order important
// router.post("/upload-dp", isLogIn, upload.single("avatar"), uploadDp);
// router.get("/me", isLogIn, showDp);
// router.get("/list", isLogIn, getUsers);
// router.get("/:id", isLogIn, getDetails);

// module.exports = router;
