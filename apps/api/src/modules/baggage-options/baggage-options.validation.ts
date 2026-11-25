import { z } from "zod";

export const saveBaggageOptionsSchema = z.object({
    options: z.array(z.object({
        id: z.string().uuid().optional(),
        weightKg: z.number().min(0.1).max(100).multipleOf(0.01),
        price: z.number().min(0).max(100000).multipleOf(0.01),
    })).min(1).max(20),
}).superRefine(({ options }, context) => {
    const weights = options.map((option) => option.weightKg);
    if (new Set(weights).size !== weights.length) {
        context.addIssue({ code: "custom", path: ["options"], message: "Each baggage weight must be unique." });
    }
});

export type SaveBaggageOptionsInput = z.infer<typeof saveBaggageOptionsSchema>;
