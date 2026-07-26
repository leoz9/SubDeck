"use client";

import { useSyncExternalStore } from "react";

function getTimeOfDayGreeting(hour: number) {
  if (hour < 5) {
    return "Good night";
  }
  if (hour < 12) {
    return "Good morning";
  }
  if (hour < 18) {
    return "Good afternoon";
  }
  return "Good evening";
}

const subscribe = () => () => {};

/**
 * Time-of-day greeting based on the visitor's local clock. Rendered as a
 * neutral "Hello" on the server, then upgraded on the client so the greeting
 * never reflects the server's timezone.
 */
export function Greeting({ name }: { name: string }) {
  const greeting = useSyncExternalStore(
    subscribe,
    () => getTimeOfDayGreeting(new Date().getHours()),
    () => "Hello"
  );

  return (
    <>
      {greeting}, {name}
    </>
  );
}
