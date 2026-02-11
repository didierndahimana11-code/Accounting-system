import type { Express } from "express";
import type { Server } from "http";
import { z } from "zod";
import { api } from "@shared/routes";
import { storage } from "./storage";

function zodErrorToPayload(err: z.ZodError) {
  const first = err.errors[0];
  return {
    message: first?.message ?? "Invalid request",
    field: first?.path?.length ? first.path.join(".") : undefined,
  };
}

export async function registerRoutes(
  httpServer: Server,
  app: Express,
): Promise<Server> {
  app.get(api.dashboard.summary.path, async (_req, res) => {
    const summary = await storage.getDashboardSummary();
    res.json(summary);
  });

  app.get(api.finance.transactions.list.path, async (req, res) => {
    const input = api.finance.transactions.list.input?.parse(req.query);
    const txns = await storage.listTransactions(input ?? undefined);
    res.json(txns);
  });

  app.post(api.finance.transactions.create.path, async (req, res) => {
    try {
      const input = api.finance.transactions.create.input.parse(req.body);
      const created = await storage.createTransaction(input);
      res.status(201).json(created);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json(zodErrorToPayload(err));
      }
      throw err;
    }
  });

  app.put(api.finance.transactions.update.path, async (req, res) => {
    try {
      const id = z.coerce.number().int().positive().parse(req.params.id);
      const input = api.finance.transactions.update.input.parse(req.body);
      const updated = await storage.updateTransaction(id, input);
      if (!updated) return res.status(404).json({ message: "Not found" });
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json(zodErrorToPayload(err));
      }
      throw err;
    }
  });

  app.delete(api.finance.transactions.delete.path, async (req, res) => {
    const id = z.coerce.number().int().positive().parse(req.params.id);
    const ok = await storage.deleteTransaction(id);
    if (!ok) return res.status(404).json({ message: "Not found" });
    res.status(204).send();
  });

  app.get(api.finance.statements.pnl.path, async (req, res) => {
    const input = api.finance.statements.pnl.input?.parse(req.query);
    const result = await storage.getProfitAndLoss(input ?? undefined);
    res.json(result);
  });

  app.get(api.finance.statements.cashFlow.path, async (req, res) => {
    const input = api.finance.statements.cashFlow.input?.parse(req.query);
    const result = await storage.getCashFlow(input ?? undefined);
    res.json(result);
  });

  app.get(api.finance.statements.balanceSheet.path, async (req, res) => {
    const input = api.finance.statements.balanceSheet.input?.parse(req.query);
    const result = await storage.getBalanceSheet(input ?? undefined);
    res.json(result);
  });

  app.get(api.inventory.categories.list.path, async (_req, res) => {
    res.json(await storage.listCategories());
  });

  app.post(api.inventory.categories.create.path, async (req, res) => {
    try {
      const input = api.inventory.categories.create.input.parse(req.body);
      const created = await storage.createCategory(input);
      res.status(201).json(created);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorToPayload(err));
      throw err;
    }
  });

  app.put(api.inventory.categories.update.path, async (req, res) => {
    try {
      const id = z.coerce.number().int().positive().parse(req.params.id);
      const input = api.inventory.categories.update.input.parse(req.body);
      const updated = await storage.updateCategory(id, input);
      if (!updated) return res.status(404).json({ message: "Not found" });
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorToPayload(err));
      throw err;
    }
  });

  app.delete(api.inventory.categories.delete.path, async (req, res) => {
    const id = z.coerce.number().int().positive().parse(req.params.id);
    const ok = await storage.deleteCategory(id);
    if (!ok) return res.status(404).json({ message: "Not found" });
    res.status(204).send();
  });

  app.get(api.inventory.suppliers.list.path, async (_req, res) => {
    res.json(await storage.listSuppliers());
  });

  app.post(api.inventory.suppliers.create.path, async (req, res) => {
    try {
      const input = api.inventory.suppliers.create.input.parse(req.body);
      const created = await storage.createSupplier(input);
      res.status(201).json(created);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorToPayload(err));
      throw err;
    }
  });

  app.put(api.inventory.suppliers.update.path, async (req, res) => {
    try {
      const id = z.coerce.number().int().positive().parse(req.params.id);
      const input = api.inventory.suppliers.update.input.parse(req.body);
      const updated = await storage.updateSupplier(id, input);
      if (!updated) return res.status(404).json({ message: "Not found" });
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorToPayload(err));
      throw err;
    }
  });

  app.delete(api.inventory.suppliers.delete.path, async (req, res) => {
    const id = z.coerce.number().int().positive().parse(req.params.id);
    const ok = await storage.deleteSupplier(id);
    if (!ok) return res.status(404).json({ message: "Not found" });
    res.status(204).send();
  });

  app.get(api.inventory.products.list.path, async (req, res) => {
    const input = api.inventory.products.list.input?.parse(req.query);
    const items = await storage.listProducts(input ?? undefined);
    res.json(items);
  });

  app.get(api.inventory.products.get.path, async (req, res) => {
    const id = z.coerce.number().int().positive().parse(req.params.id);
    const product = await storage.getProduct(id);
    if (!product) return res.status(404).json({ message: "Not found" });
    res.json(product);
  });

  app.post(api.inventory.products.create.path, async (req, res) => {
    try {
      const input = api.inventory.products.create.input.parse(req.body);
      const created = await storage.createProduct(input as any);
      res.status(201).json(created);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorToPayload(err));
      throw err;
    }
  });

  app.put(api.inventory.products.update.path, async (req, res) => {
    try {
      const id = z.coerce.number().int().positive().parse(req.params.id);
      const input = api.inventory.products.update.input.parse(req.body);
      const updated = await storage.updateProduct(id, input as any);
      if (!updated) return res.status(404).json({ message: "Not found" });
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorToPayload(err));
      throw err;
    }
  });

  app.delete(api.inventory.products.delete.path, async (req, res) => {
    const id = z.coerce.number().int().positive().parse(req.params.id);
    const ok = await storage.deleteProduct(id);
    if (!ok) return res.status(404).json({ message: "Not found" });
    res.status(204).send();
  });

  app.get(api.inventory.movements.list.path, async (req, res) => {
    const input = api.inventory.movements.list.input?.parse(req.query);
    const items = await storage.listInventoryMovements(input ?? undefined);
    res.json(items);
  });

  app.post(api.inventory.movements.create.path, async (req, res) => {
    try {
      const input = api.inventory.movements.create.input.parse(req.body);
      const created = await storage.createInventoryMovement(input);
      res.status(201).json(created);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorToPayload(err));
      throw err;
    }
  });

  app.get(api.sales.customers.list.path, async (_req, res) => {
    res.json(await storage.listCustomers());
  });

  app.post(api.sales.customers.create.path, async (req, res) => {
    try {
      const input = api.sales.customers.create.input.parse(req.body);
      const created = await storage.createCustomer(input);
      res.status(201).json(created);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorToPayload(err));
      throw err;
    }
  });

  app.put(api.sales.customers.update.path, async (req, res) => {
    try {
      const id = z.coerce.number().int().positive().parse(req.params.id);
      const input = api.sales.customers.update.input.parse(req.body);
      const updated = await storage.updateCustomer(id, input);
      if (!updated) return res.status(404).json({ message: "Not found" });
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorToPayload(err));
      throw err;
    }
  });

  app.delete(api.sales.customers.delete.path, async (req, res) => {
    const id = z.coerce.number().int().positive().parse(req.params.id);
    const ok = await storage.deleteCustomer(id);
    if (!ok) return res.status(404).json({ message: "Not found" });
    res.status(204).send();
  });

  app.get(api.sales.sales.list.path, async (req, res) => {
    const input = api.sales.sales.list.input?.parse(req.query);
    const items = await storage.listSales(input ?? undefined);
    res.json(items);
  });

  app.get(api.sales.sales.get.path, async (req, res) => {
    const id = z.coerce.number().int().positive().parse(req.params.id);
    const sale = await storage.getSale(id);
    if (!sale) return res.status(404).json({ message: "Not found" });
    res.json(sale);
  });

  app.post(api.sales.sales.create.path, async (req, res) => {
    try {
      const input = api.sales.sales.create.input.parse(req.body);
      const created = await storage.createSale(input as any);
      res.status(201).json(created);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorToPayload(err));
      throw err;
    }
  });

  app.put(api.sales.sales.update.path, async (req, res) => {
    try {
      const id = z.coerce.number().int().positive().parse(req.params.id);
      const input = api.sales.sales.update.input.parse(req.body);
      const updated = await storage.updateSale(id, input as any);
      if (!updated) return res.status(404).json({ message: "Not found" });
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorToPayload(err));
      throw err;
    }
  });

  app.delete(api.sales.sales.delete.path, async (req, res) => {
    const id = z.coerce.number().int().positive().parse(req.params.id);
    const ok = await storage.deleteSale(id);
    if (!ok) return res.status(404).json({ message: "Not found" });
    res.status(204).send();
  });

  app.get(api.sales.sales.listItems.path, async (req, res) => {
    const saleId = z.coerce.number().int().positive().parse(req.params.id);
    res.json(await storage.listSaleItems(saleId));
  });

  app.post(api.sales.sales.addItem.path, async (req, res) => {
    try {
      const saleId = z.coerce.number().int().positive().parse(req.params.id);
      const body = api.sales.sales.addItem.input.parse(req.body);
      const created = await storage.addSaleItem(saleId, {
        productId: body.productId,
        quantity: body.quantity,
        unitPrice: body.unitPrice,
        lineTotal: body.lineTotal,
      } as any);
      res.status(201).json(created);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorToPayload(err));
      throw err;
    }
  });

  app.get(api.settings.businessProfile.get.path, async (_req, res) => {
    res.json(await storage.getBusinessProfile());
  });

  app.put(api.settings.businessProfile.update.path, async (req, res) => {
    try {
      const input = api.settings.businessProfile.update.input.parse(req.body);
      const updated = await storage.upsertBusinessProfile(input);
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(zodErrorToPayload(err));
      throw err;
    }
  });

  return httpServer;
}
