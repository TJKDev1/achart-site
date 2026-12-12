import { isTicketField, initialOrders, ticketText } from "../../lib/home.ts";
import { $, onButton, press, showDialog, type Home } from "./context.ts";

export function initTrading(home: Home): void {
  const section = $("[data-section=trading]");
  const orders = initialOrders();
  const confirm = $("[data-confirm]", section);
  let account: "paper" | "live" = "paper";

  const syncOrders = () => {
    const text = ticketText(orders);
    for (const el of section.querySelectorAll<HTMLElement>("[data-t]")) {
      const field = el.dataset["t"];
      if (isTicketField(field)) el.textContent = text[field];
    }
  };
  const syncAccount = () => {
    const paper = account === "paper";
    press("[data-acct-v]", (b) => b.dataset["acctV"] === account, section);
    $("[data-paper-badge]", section).hidden = !paper;
    $("[data-acct]", section).textContent = paper ? "Paper account" : "Live account";
    $("[data-confirm-acct]", section).textContent = paper ? "Paper" : "Live money";
    $("[data-review]", section).textContent = paper ? "Review paper order" : "Review order";
  };

  home.chart("trade", { orders }, { barPx: 9, topMin: 96, rightPad: 10, onOrders: syncOrders });
  onButton(section, "[data-acct-v]", (b) => {
    account = b.dataset["acctV"] === "live" ? "live" : "paper";
    syncAccount();
  });
  onButton(section, "[data-review]", () => {
    showDialog(confirm, true);
    $("[data-cancel]", confirm).focus();
  });
  onButton(section, "[data-cancel]", () => {
    showDialog(confirm, false);
  });
  syncOrders();
  syncAccount();
}
