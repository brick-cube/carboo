import { createHash } from "node:crypto";
import { Router } from "express";
import { env } from "../../config/env.js";
import { AppError } from "../../common/errors/app-error.js";
import { authenticate } from "../../common/middleware/authenticate.js";
import { authorize } from "../../common/middleware/authorize.js";
import { UserRole } from "../../generated/prisma/client.js";

const router = Router();
const folder = "carboo/vehicles";

router.use(authenticate, authorize(UserRole.ADMIN));

router.post("/sign", (_req, res) => {
    if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
        throw new AppError("UPLOAD_NOT_CONFIGURED", "Vehicle image uploads are not configured. Add the Cloudinary credentials to the API environment.", 503);
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const parameters = `folder=${folder}&timestamp=${timestamp}`;
    const signature = createHash("sha1").update(`${parameters}${env.CLOUDINARY_API_SECRET}`).digest("hex");

    res.json({
        success: true,
        data: { cloudName: env.CLOUDINARY_CLOUD_NAME, apiKey: env.CLOUDINARY_API_KEY, timestamp, folder, signature },
    });
});

export default router;
