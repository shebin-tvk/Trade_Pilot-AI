const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});

export const formatPaise = (paise: number) => {
  return inr.format(paise / 100);
};