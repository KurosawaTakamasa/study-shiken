// CF-4 で中身を書く（手分けの準備のための空の形）
import { Hono } from "hono";

import type { AppEnv } from "../env";

export const studyDiaryRoutes = new Hono<AppEnv>();
