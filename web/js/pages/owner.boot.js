import * as auth from "../auth.js";
import { loadCatalog, loadGallery } from "../catalog.js";
import { referenceUrl } from "../booking.js";
import * as owner from "../owner.js";
import { createInvoice, newPaymentAttempt, recordCounterPayment, recordSaleCashTender, voidOpenSale, receipt, customerLoyaltyStatus, customers, eodExpected, closeShift } from "../staff.js";
import { pendingReceipts, reviewPayment, requestReceiptReupload, receiptUrl, savePaymentQr, pendingReschedules, reviewReschedule, sameReference } from "../receipts.js";
import { watchOwnerBoard } from "../realtime.js";
import * as phone from "../phonebook.js";
// Loader.wrap() puts the loading screen in front of EVERY async call (FN.raw = same calls, silent).
window.FN = (window.Loader ? Loader.wrap : (x) => x)({ ...auth, ...owner, createInvoice, newPaymentAttempt, recordCounterPayment, recordSaleCashTender, voidOpenSale, receipt, customerLoyaltyStatus, customers, eodExpected, closeShift, referenceUrl, pendingReceipts, reviewPayment, requestReceiptReupload, receiptUrl, savePaymentQr, pendingReschedules, reviewReschedule, sameReference, loadCatalog, loadGallery, watchOwnerBoard, ...phone });
window.__fnReady();

