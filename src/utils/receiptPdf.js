import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Alert, Platform } from 'react-native';

/**
 * Generate and download/share a PDF receipt for a transaction.
 * @param {Object} txDetails
 * @param {string} txDetails.txId - Transaction reference ID
 * @param {string|number} txDetails.amount - Transaction amount
 * @param {string} txDetails.recipient - Recipient name/phone
 * @param {string} txDetails.recipientPhone - Recipient phone number
 * @param {string} txDetails.senderName - Sender user name
 * @param {string} txDetails.senderPhone - Sender phone
 * @param {string} txDetails.purpose - Transaction purpose
 * @param {string} txDetails.remarks - Transaction remarks/note
 * @param {string|Date} txDetails.date - Transaction date
 */
export const downloadReceiptPdf = async (txDetails) => {
  try {
    const {
      txId = `TXN-${Date.now().toString().slice(-8)}`,
      amount = '0',
      recipient = 'Recipient',
      recipientPhone = '',
      senderName = 'SmartWallet User',
      senderPhone = '',
      purpose = 'Transfer',
      remarks = '',
      date = new Date().toLocaleString()
    } = txDetails || {};

    const formattedAmount = parseFloat(amount || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });

    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Payment Receipt</title>
  <style>
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
    }
    body {
      background-color: #f8fafc;
      padding: 40px 20px;
      color: #1e293b;
    }
    .receipt-card {
      max-width: 520px;
      margin: 0 auto;
      background: #ffffff;
      border-radius: 20px;
      padding: 36px 32px;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.05);
      border: 1px solid #e2e8f0;
    }
    .header {
      text-align: center;
      padding-bottom: 24px;
      border-bottom: 2px dashed #e2e8f0;
    }
    .brand-badge {
      display: inline-block;
      background: linear-gradient(135deg, #4f46e5, #7c3aed);
      color: #ffffff;
      padding: 6px 16px;
      border-radius: 20px;
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 0.5px;
      text-transform: uppercase;
      margin-bottom: 12px;
    }
    .status-icon {
      width: 56px;
      height: 56px;
      border-radius: 28px;
      background-color: #dcfce7;
      color: #16a34a;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 28px;
      margin: 0 auto 12px;
    }
    .title {
      font-size: 22px;
      font-weight: 800;
      color: #0f172a;
      margin-bottom: 4px;
    }
    .subtitle {
      font-size: 13px;
      color: #64748b;
    }
    .amount-box {
      text-align: center;
      padding: 24px 0;
      margin: 20px 0;
      background: #f1f5f9;
      border-radius: 16px;
    }
    .amount-label {
      font-size: 12px;
      text-transform: uppercase;
      font-weight: 700;
      color: #64748b;
      letter-spacing: 0.8px;
      margin-bottom: 6px;
    }
    .amount-value {
      font-size: 34px;
      font-weight: 800;
      color: #0f172a;
      letter-spacing: -0.5px;
    }
    .details-list {
      margin-top: 20px;
    }
    .detail-row {
      display: flex;
      justify-content: space-between;
      padding: 11px 0;
      border-bottom: 1px solid #f1f5f9;
      font-size: 14px;
    }
    .detail-row:last-child {
      border-bottom: none;
    }
    .label {
      color: #64748b;
      font-weight: 500;
    }
    .value {
      color: #0f172a;
      font-weight: 700;
      text-align: right;
    }
    .footer {
      margin-top: 28px;
      padding-top: 20px;
      border-top: 1px solid #e2e8f0;
      text-align: center;
      font-size: 12px;
      color: #94a3b8;
      line-height: 1.5;
    }
    .ref-code {
      font-family: monospace;
      font-weight: 700;
      color: #4f46e5;
    }
  </style>
</head>
<body>
  <div class="receipt-card">
    <div class="header">
      <div class="brand-badge">SmartWallet Official Receipt</div>
      <div class="status-icon">✓</div>
      <div class="title">Payment Successful</div>
      <div class="subtitle">Transaction has been completed and verified</div>
    </div>

    <div class="amount-box">
      <div class="amount-label">Amount Transferred</div>
      <div class="amount-value">Rs. ${formattedAmount}</div>
    </div>

    <div class="details-list">
      <div class="detail-row">
        <span class="label">Reference ID</span>
        <span class="value ref-code">${txId}</span>
      </div>
      <div class="detail-row">
        <span class="label">Date & Time</span>
        <span class="value">${date}</span>
      </div>
      <div class="detail-row">
        <span class="label">Recipient</span>
        <span class="value">${recipient}</span>
      </div>
      ${recipientPhone ? `
      <div class="detail-row">
        <span class="label">Recipient Phone</span>
        <span class="value">${recipientPhone}</span>
      </div>` : ''}
      <div class="detail-row">
        <span class="label">Sender</span>
        <span class="value">${senderName}</span>
      </div>
      ${senderPhone ? `
      <div class="detail-row">
        <span class="label">Sender Phone</span>
        <span class="value">${senderPhone}</span>
      </div>` : ''}
      <div class="detail-row">
        <span class="label">Purpose</span>
        <span class="value">${purpose}</span>
      </div>
      ${remarks ? `
      <div class="detail-row">
        <span class="label">Remarks</span>
        <span class="value">${remarks}</span>
      </div>` : ''}
      <div class="detail-row">
        <span class="label">Payment Channel</span>
        <span class="value">SmartWallet Balance</span>
      </div>
      <div class="detail-row">
        <span class="label">Status</span>
        <span class="value" style="color: #16a34a;">COMPLETED</span>
      </div>
    </div>

    <div class="footer">
      Thank you for using SmartWallet.<br />
      This is a system-generated electronic receipt and does not require a physical signature.
    </div>
  </div>
</body>
</html>
    `;

    // 1. Generate PDF file via expo-print
    const { uri } = await Print.printToFileAsync({
      html: htmlContent,
      base64: false
    });

    // 2. Share / Save PDF file via expo-sharing
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, {
        UTI: '.pdf',
        mimeType: 'application/pdf',
        dialogTitle: 'Download Payment Receipt'
      });
    } else {
      Alert.alert('Receipt Generated', `PDF saved at:\n${uri}`);
    }

    return uri;
  } catch (error) {
    console.error('Error generating receipt PDF:', error);
    Alert.alert('Error', 'Could not generate receipt PDF. Please try again.');
    throw error;
  }
};
