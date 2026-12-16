import { Resend } from "resend";

const escapeHtml = (value = "") =>
  String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[char],
  );

const formatPrice = (amount = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

const getImageUrl = (image) => {
  if (!image) return "";

  if (/^https?:\/\//i.test(image)) {
    return image;
  }

  const base = process.env.IMAGE_BASE_URL;

  if (!base) return "";

  return `${base.replace(/\/$/, "")}/${image.replace(/^\//, "")}`;
};

const createOrderEmailHTML = (order) => {
  const itemsHTML = order.items
    .map((item) => {
      const itemTotal = item.price * item.quantity;
      const imageUrl = getImageUrl(item.image);

      return `
      <tr>
        <td style="padding:16px 8px;border-bottom:1px solid #eeeeee;">
          <table width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td width="75" valign="top">
                ${
                  imageUrl
                    ? `<img src="${escapeHtml(imageUrl)}"
                         width="65" height="65"
                         style="object-fit:contain;border-radius:8px;"
                         alt="${escapeHtml(item.name)}"/>`
                    : `<div style="width:65px;height:65px;background:#f3f3f3;border-radius:8px;"></div>`
                }
              </td>
              <td valign="top" style="padding-left:10px;">
                <strong style="font-size:15px;color:#171717;">
                  ${escapeHtml(item.name)}
                </strong>
                <p style="margin:5px 0;color:#777;font-size:12px;">
                  SKU: ${escapeHtml(item.sku || "N/A")}
                </p>
                <p style="margin:5px 0;color:#777;font-size:13px;">
                  Quantity: ${item.quantity}
                </p>
                <p style="margin:5px 0;color:#777;font-size:13px;">
                  Unit Price: ${formatPrice(item.price)}
                </p>
              </td>
              <td align="right" valign="top">
                <strong style="color:#171717;">
                  ${formatPrice(itemTotal)}
                </strong>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    `;
    })
    .join("");

  const address = order.shippingAddress || {};

  const addressHTML = [
    address.fullName,
    address.phone,
    address.addressLine1,
    address.addressLine2,
    address.city,
    address.state,
    address.postalCode,
    address.country,
  ]
    .filter(Boolean)
    .map((part) => escapeHtml(part))
    .join("<br/>");

  const frontendUrl = (process.env.USER_FRONTEND_URL || "").replace(/\/$/, "");

  const ordersUrl = frontendUrl ? `${frontendUrl}/my-orders` : "";

  return `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="UTF-8"/>
    <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
    <title>Shopora Order Confirmation</title>
  </head>

  <body style="margin:0;padding:20px;background:#f5f5f5;font-family:Arial,sans-serif;color:#171717;">

    <div style="max-width:650px;margin:auto;background:#ffffff;border-radius:12px;overflow:hidden;">

      <div style="background:#171717;padding:25px;text-align:center;">
        <h1 style="margin:0;color:#ffffff;letter-spacing:3px;">
          SHOPORA
        </h1>
        <p style="color:#d6a86a;margin:8px 0 0;">
          YOUR STYLE, YOUR SHOP
        </p>
      </div>

      <div style="padding:25px;">

        <h2 style="color:#171717;">Thank you for your order!</h2>

        <p style="color:#666;line-height:1.6;">
          Hello ${escapeHtml(order.customer.name)},
          <br/>
          Your order has been successfully placed.
          Below are your complete order details.
        </p>

        <div style="background:#f7f5f0;padding:18px;border-radius:8px;margin:20px 0;">

          <p><strong>Order Number:</strong>
            ${escapeHtml(order.orderNumber)}
          </p>

          <p><strong>Order Date:</strong>
            ${new Date(order.createdAt || Date.now()).toLocaleString("en-IN", {
              timeZone: "Asia/Kolkata",
            })}
          </p>

          <p><strong>Order Status:</strong>
            ${escapeHtml(order.orderStatus)}
          </p>

        </div>

        <h3 style="border-bottom:2px solid #d6a86a;padding-bottom:10px;">
          Product Details
        </h3>

        <table width="100%" cellpadding="0" cellspacing="0">
          ${itemsHTML}
        </table>

        <h3 style="border-bottom:2px solid #d6a86a;padding-bottom:10px;margin-top:30px;">
          Order Summary
        </h3>

        <table width="100%" cellpadding="8" cellspacing="0">

          <tr>
            <td>Subtotal</td>
            <td align="right">${formatPrice(order.subtotal)}</td>
          </tr>

          <tr>
            <td>Shipping Charges</td>
            <td align="right">${formatPrice(order.shippingCost)}</td>
          </tr>

          ${
            order.couponCode
              ? `<tr>
                   <td>Coupon (${escapeHtml(order.couponCode)})</td>
                   <td align="right">${formatPrice(order.discount)}</td>
                 </tr>`
              : order.discount > 0
                ? `<tr>
                     <td>Discount</td>
                     <td align="right">${formatPrice(order.discount)}</td>
                   </tr>`
                : ""
          }

          <tr>
            <td colspan="2" style="border-top:2px solid #eeeeee;"></td>
          </tr>

          <tr>
            <td><strong style="font-size:18px;">Grand Total</strong></td>
            <td align="right">
              <strong style="font-size:20px;color:#16a34a;">
                ${formatPrice(order.totalAmount)}
              </strong>
            </td>
          </tr>

        </table>

        <h3 style="border-bottom:2px solid #d6a86a;padding-bottom:10px;margin-top:30px;">
          Delivery Address
        </h3>

        <div style="background:#f7f5f0;padding:18px;border-radius:8px;line-height:1.8;">
          ${addressHTML}
        </div>

        <h3 style="border-bottom:2px solid #d6a86a;padding-bottom:10px;margin-top:30px;">
          Payment Information
        </h3>

        <p><strong>Payment Method:</strong>
          ${escapeHtml(order.paymentMethod)}
        </p>

        <p><strong>Payment Status:</strong>
          ${escapeHtml(order.paymentStatus)}
        </p>

        ${
          order.customerNote
            ? `<p><strong>Customer Note:</strong>
                ${escapeHtml(order.customerNote)}</p>`
            : ""
        }

        ${
          order.trackingNumber
            ? `<h3>Tracking Information</h3>
               <p>Courier: ${escapeHtml(order.courierName)}</p>
               <p>Tracking Number: ${escapeHtml(order.trackingNumber)}</p>
               ${
                 /^https?:\/\//i.test(order.trackingUrl || "")
                   ? `<p><a href="${escapeHtml(order.trackingUrl)}">Track Your Order</a></p>`
                   : ""
               }`
            : ""
        }

        ${
          ordersUrl
            ? `<div style="text-align:center;margin:30px 0;">
                 <a href="${escapeHtml(ordersUrl)}"
                    style="background:#171717;color:#ffffff;text-decoration:none;padding:14px 28px;border-radius:6px;display:inline-block;">
                    VIEW MY ORDERS
                 </a>
               </div>`
            : ""
        }

        <div style="border-top:1px solid #eeeeee;margin-top:30px;padding-top:20px;text-align:center;">

          <h3 style="color:#171717;">Thank you for shopping with Shopora!</h3>

          <p style="color:#777;font-size:13px;">
            We appreciate your trust in us.
          </p>

          <p style="color:#999;font-size:11px;">
            This is an automated email. Please do not reply.
          </p>

        </div>

      </div>
    </div>

  </body>
  </html>
  `;
};

const getResendClient = () => {
  const apiKey = process.env.RESEND_API_KEY?.trim();

  if (!apiKey) {
    throw new Error("RESEND_API_KEY is missing from environment variables.");
  }

  return new Resend(apiKey);
};

const sendOrderConfirmationEmail = async (order) => {
  const resend = getResendClient();

  const { data, error } = await resend.emails.send({
    from: process.env.EMAIL_FROM || "Shopora <onboarding@resend.dev>",
    to: [order.customer.email],
    subject: `Order Confirmed - ${order.orderNumber} | Shopora`,
    text: `Hi ${order.customer.name}, your order ${order.orderNumber} has been placed successfully. View your order details in your Shopora account.`,
    html: createOrderEmailHTML(order),
  });

  if (error) {
    throw new Error(`Resend failed to send order confirmation: ${error.message}`);
  }

  return data;
};

export const sendOrderDeliveredEmail = async (order) => {
  const customerName = order.customer?.name || "there";
  const orderNumber = order.orderNumber || "your order";
  const deliveredAt = new Date(order.deliveredAt || Date.now()).toLocaleString(
    "en-IN",
    { timeZone: "Asia/Kolkata" },
  );
  const frontendUrl = (process.env.USER_FRONTEND_URL || "").replace(/\/$/, "");
  const ordersUrl = frontendUrl ? `${frontendUrl}/my-orders` : "";
  const total = formatPrice(order.totalAmount);

  const html = `
    <!DOCTYPE html>
    <html>
      <body style="margin:0;padding:24px;background:#f5f5f5;font-family:Arial,sans-serif;color:#171717;">
        <div style="max-width:600px;margin:auto;background:#fff;border-radius:12px;overflow:hidden;">
          <div style="padding:24px;background:#171717;text-align:center;color:#fff;">
            <h1 style="margin:0;letter-spacing:3px;">SHOPORA</h1>
          </div>
          <div style="padding:28px;">
            <h2 style="margin-top:0;">Your order has been delivered</h2>
            <p style="color:#555;line-height:1.6;">
              Hi ${escapeHtml(customerName)}, your order has been marked as delivered.
              We hope you enjoy your purchase.
            </p>
            <div style="margin:20px 0;padding:16px;background:#f7f5f0;border-radius:8px;line-height:1.8;">
              <strong>Order number:</strong> ${escapeHtml(orderNumber)}<br/>
              <strong>Delivered:</strong> ${escapeHtml(deliveredAt)}<br/>
              <strong>Total:</strong> ${escapeHtml(total)}
            </div>
            ${
              ordersUrl
                ? `<p style="text-align:center;margin:26px 0;">
                     <a href="${escapeHtml(ordersUrl)}" style="display:inline-block;padding:12px 24px;border-radius:8px;background:#171717;color:#fff;text-decoration:none;">View my orders</a>
                   </p>`
                : ""
            }
            <p style="color:#777;font-size:13px;line-height:1.6;">
              If you have not received your order, please contact
              <a href="mailto:support@shopora.com">support@shopora.com</a>.
            </p>
            <p style="margin-top:28px;color:#999;font-size:11px;text-align:center;">
              Thank you for shopping with Shopora.
            </p>
          </div>
        </div>
      </body>
    </html>
  `;

  const text = [
    `Hi ${customerName},`,
    `Your order ${orderNumber} has been marked as delivered.`,
    `Delivered: ${deliveredAt}`,
    `Total: ${total}`,
    ordersUrl ? `View your orders: ${ordersUrl}` : "",
    "If you have not received your order, contact support@shopora.com.",
  ]
    .filter(Boolean)
    .join("\n\n");

  const resend = getResendClient();

  const { data, error } = await resend.emails.send({
    from: process.env.EMAIL_FROM || "Shopora <onboarding@resend.dev>",
    to: [order.customer.email],
    subject: `Your order has been delivered - ${orderNumber} | Shopora`,
    text,
    html,
  });

  if (error) {
    throw new Error(`Resend failed to send delivery email: ${error.message}`);
  }

  return data;
};

export default sendOrderConfirmationEmail;
