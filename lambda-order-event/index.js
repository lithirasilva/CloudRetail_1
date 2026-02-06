/**
 * AWS Lambda handler for order-created events.
 * Invoked via Function URL from order-service webhook or via EventBridge rule.
 * 
 * Features:
 * - Logs order to CloudWatch
 * - Sends email notification via SNS (admin notification)
 * - Sends email to customer via SES (if configured and verified)
 * 
 * Event patterns:
 * - Function URL: event.body contains JSON string with order details
 * - EventBridge: event.detail contains order details directly
 */

const { SNSClient, PublishCommand } = require("@aws-sdk/client-sns");
const { SESClient, SendEmailCommand } = require("@aws-sdk/client-ses");

const snsClient = new SNSClient({ region: process.env.AWS_REGION || "ap-south-1" });
const sesClient = new SESClient({ region: process.env.AWS_REGION || "ap-south-1" });

const SNS_TOPIC_ARN = process.env.SNS_TOPIC_ARN;
const SES_SENDER_EMAIL = process.env.SES_SENDER_EMAIL;

exports.handler = async (event) => {
  console.log("Lambda invoked with event:", JSON.stringify(event));
  
  // Parse body - handle both Function URL (POST body) and EventBridge (detail)
  let orderData;
  if (event.body) {
    // Function URL invocation
    orderData = typeof event.body === "string" ? JSON.parse(event.body) : event.body;
    orderData = orderData.detail || orderData;
  } else if (event.detail) {
    // EventBridge invocation
    orderData = event.detail;
  } else {
    orderData = event;
  }
  
  console.log("Processing order event:", JSON.stringify(orderData));
  
  // Extract order details
  const orderId = orderData.order_id || orderData.orderId || "unknown";
  const username = orderData.username || "unknown"; // This is the customer's email
  const productName = orderData.product_name || orderData.productName || "unknown";
  const quantity = orderData.quantity || 1;
  const status = orderData.status || "pending";
  const price = orderData.product_price || orderData.productPrice || 0;
  const totalPrice = (price * quantity).toFixed(2);
  
  console.log(`Order processed: ID=${orderId}, User=${username}, Product=${productName}, Qty=${quantity}, Status=${status}`);
  
  const notifications = [];
  
  // 1. Send SNS notification (for admin subscribers)
  if (SNS_TOPIC_ARN) {
    const snsMessage = `
New Order Received - CloudRetail

Order ID: ${orderId}
Customer: ${username}
Product: ${productName}
Quantity: ${quantity}
Total: $${totalPrice}
Status: ${status}
Time: ${new Date().toISOString()}
    `.trim();

    try {
      const snsCommand = new PublishCommand({
        TopicArn: SNS_TOPIC_ARN,
        Subject: `[CloudRetail] New Order #${orderId}`,
        Message: snsMessage,
      });
      await snsClient.send(snsCommand);
      console.log(`SNS notification sent for order ${orderId}`);
      notifications.push("SNS");
    } catch (err) {
      console.error("Failed to send SNS notification:", err.message);
    }
  }
  
  // 2. Send SES email directly to customer (if configured)
  if (SES_SENDER_EMAIL && username && username.includes("@")) {
    const emailHtml = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #1e293b; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
    .content { background: #f8fafc; padding: 20px; border: 1px solid #e2e8f0; }
    .order-details { background: white; padding: 15px; border-radius: 8px; margin: 15px 0; }
    .footer { text-align: center; padding: 20px; color: #64748b; font-size: 12px; }
    .highlight { color: #3b82f6; font-weight: bold; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Order Confirmation</h1>
    </div>
    <div class="content">
      <p>Hi there,</p>
      <p>Thank you for your order! We're excited to confirm that we've received your order.</p>
      
      <div class="order-details">
        <h3>Order Details</h3>
        <p><strong>Order ID:</strong> <span class="highlight">${orderId}</span></p>
        <p><strong>Product:</strong> ${productName}</p>
        <p><strong>Quantity:</strong> ${quantity}</p>
        <p><strong>Total:</strong> $${totalPrice}</p>
        <p><strong>Status:</strong> ${status}</p>
      </div>
      
      <p>We'll send you another email when your order ships.</p>
      <p>Thank you for shopping with CloudRetail!</p>
    </div>
    <div class="footer">
      <p>This is an automated message from CloudRetail.</p>
      <p>If you have questions, please contact our support team.</p>
    </div>
  </div>
</body>
</html>
    `.trim();

    const emailText = `
Order Confirmation - CloudRetail

Thank you for your order!

Order Details:
- Order ID: ${orderId}
- Product: ${productName}
- Quantity: ${quantity}
- Total: $${totalPrice}
- Status: ${status}

We'll send you another email when your order ships.

Thank you for shopping with CloudRetail!
    `.trim();

    try {
      const sesCommand = new SendEmailCommand({
        Source: SES_SENDER_EMAIL,
        Destination: {
          ToAddresses: [username],
        },
        Message: {
          Subject: { Data: `Order Confirmation #${orderId} - CloudRetail` },
          Body: {
            Html: { Data: emailHtml },
            Text: { Data: emailText },
          },
        },
      });
      await sesClient.send(sesCommand);
      console.log(`SES email sent to ${username} for order ${orderId}`);
      notifications.push("SES");
    } catch (err) {
      console.error("Failed to send SES email:", err.message);
      // Common errors: 
      // - Email address is not verified (sandbox mode)
      // - Sender email is not verified
    }
  }
  
  return {
    statusCode: 200,
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      message: "Order event processed successfully",
      orderId: orderId,
      notifications: notifications,
      timestamp: new Date().toISOString()
    })
  };
};
