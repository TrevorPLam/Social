import { Router, type IRouter } from "express";
import healthRouter from "./health";
import usersRouter from "./users";
import feedRouter from "./feed";
import postsRouter from "./posts";
import conversationsRouter from "./conversations";
import notificationsRouter from "./notifications";
import hashtagsRouter from "./hashtags";
import storiesRouter from "./stories";
import storageRouter from "./storage";

const router: IRouter = Router();

router.use(healthRouter);
router.use(usersRouter);
router.use(feedRouter);
router.use(postsRouter);
router.use(conversationsRouter);
router.use(notificationsRouter);
router.use(hashtagsRouter);
router.use(storiesRouter);
router.use(storageRouter);

export default router;
