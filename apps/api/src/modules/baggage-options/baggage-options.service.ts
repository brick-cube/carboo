import { prisma } from "../../config/database.js";
import type { SaveBaggageOptionsInput } from "./baggage-options.validation.js";

const orderBy = [{ weightKg: "asc" as const }, { sortOrder: "asc" as const }];

export async function listActiveBaggageOptions() {
    return prisma.baggageOption.findMany({ where: { isActive: true }, orderBy });
}

export async function saveBaggageOptions(input: SaveBaggageOptionsInput) {
    return prisma.$transaction(async (tx) => {
        const ids = input.options.flatMap((option) => option.id ? [option.id] : []);
        if (ids.length) {
            await tx.baggageOption.updateMany({ where: { id: { notIn: ids } }, data: { isActive: false } });
        } else {
            await tx.baggageOption.updateMany({ where: { isActive: true }, data: { isActive: false } });
        }

        const sortedOptions = [...input.options].sort((a, b) => a.weightKg - b.weightKg);
        for (const [sortOrder, option] of sortedOptions.entries()) {
            const data = { weightKg: option.weightKg, price: option.price, currency: "CAD", isActive: true, sortOrder };
            if (option.id) {
                await tx.baggageOption.update({ where: { id: option.id }, data });
            } else {
                await tx.baggageOption.create({ data });
            }
        }

        return tx.baggageOption.findMany({ where: { isActive: true }, orderBy });
    });
}
