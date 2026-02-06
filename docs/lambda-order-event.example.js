/**
 * Example AWS Lambda handler for order-created events.
 * Deploy as Lambda with Function URL; set that URL as ORDER_EVENT_WEBHOOK in order-service.
 * Or use EventBridge rule (source: cloudretail.order, detail-type: OrderCreated) to invoke this Lambda.
 */
exports.handler = async (event) => {
  // When invoked via Function URL (POST from order-service), event is the request body.
  const body = typeof event.body === "string" ? JSON.parse(event.body || "{}") : event;
  const detail = body.detail || body;
  console.log("OrderCreated", JSON.stringify(detail));
  // Optional: send SNS/SES, write to DynamoDB, or push to EventBridge for other consumers.
  return { statusCode: 200, body: "OK" };
};
