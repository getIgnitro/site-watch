/* pay-config.js - KN online payment links, one per plan.
   Paste each plan's Stripe payment link between the quotes (it starts with https://buy.stripe.com/).
   A plan left as '' takes the order by form instead and we send the payment link by email. */
window.KN_PAY = {
  launch: 'https://buy.stripe.com/4gM3cw0s09XObMi5zk28800',      // Launch website plan      $99 a month
  business: 'https://buy.stripe.com/00weVeb6E3zqeYu8Lw28801',    // Business website plan    $179 a month
  pro: 'https://buy.stripe.com/7sY14odeMee43fM8Lw28802',         // Pro website plan         $329 a month
  store: 'https://buy.stripe.com/14AbJ2deM8TK17E9PA28803',       // Store website plan       $499 a month
  essential: 'https://buy.stripe.com/28E9AU6Qo5Hy9Ea4vg28804',   // Essential social plan    $499 a month
  growth: 'https://buy.stripe.com/cNi3cweiQ6LC03A2n828805',      // Growth social plan       $899 a month
  full: 'https://buy.stripe.com/7sY28sgqY9XOcQmf9U28806',        // Full social plan         $1,799 a month

  // One payment (Pay once on start.html). Empty = the order goes by form.
  launch_once: 'https://buy.stripe.com/6oU28sdeM7PG03A9PA28808',  // Launch, one payment of $499
  business_once: 'https://buy.stripe.com/7sYeVe6Qo8TK17Ee5Q28809',  // Business, one payment of $899
  pro_once: 'https://buy.stripe.com/4gMbJ2a2A5Hy03A5zk2880a',  // Pro, one payment of $1,650
  store_once: 'https://buy.stripe.com/7sY00kb6Efi86rYbXI2880b'   // Store, one payment of $2,490
};
