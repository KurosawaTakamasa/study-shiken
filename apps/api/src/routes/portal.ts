// CF-5 で中身を書く（手分けの準備のための空の形）
import { Hono } from "hono";

import type { AppEnv } from "../env";

export const portalRoutes = new Hono<AppEnv>();
