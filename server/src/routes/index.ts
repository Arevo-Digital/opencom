import { Router } from "express";
import health from "./health.js";
import auth from "./auth.js";
import serverInfo from "./server-info.js";
import serverSettings from "./server-settings.js";
import channels from "./channels.js";
import messages from "./messages.js";
import roles from "./roles.js";
import members from "./members.js";
import bans from "./bans.js";
import categories from "./categories.js";

const router = Router();

router.use(health);
router.use("/auth", auth);
router.use("/server", serverInfo);
router.use("/server", serverSettings);
router.use("/channels", channels);
router.use("/channels", messages);
router.use("/roles", roles);
router.use("/members", members);
router.use("/bans", bans);
router.use("/categories", categories);

export default router;
