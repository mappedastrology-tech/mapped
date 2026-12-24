"use client";

/** On the 404 page: sends "/HumanDesign", "/HUMAN DESIGN" and so on to the real calculator. */
import { useEffect } from "react";
import { calculatorAddressFor } from "@/lib/calculators/shortAddresses";

export default function CalculatorAddress() {
  useEffect(() => {
    const to = calculatorAddressFor(window.location.pathname);
    if (to) window.location.replace(to + window.location.search);
  }, []);
  return null;
}
