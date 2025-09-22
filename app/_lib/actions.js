"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth, signIn, signOut } from "./auth";
import { getBookings } from "./data-service";
import { supabase } from "./supabase";

export async function UpdateGuest(formData) {
  const session = await auth();
  if (!session) {
    throw new Error("You must be logged in to update your profile.");
  }

  const nationalID = formData.get("nationalID");
  const [nationality, countryFlag] = formData.get("nationality")?.split("%");

  if (!/^[A-Za-z0-9]{6,12}$/.test(nationalID))
    throw new Error("Invalid National ID format.");

  const updateData = {
    nationalID,
    countryFlag,
    nationality,
  };

  const { data, error } = await supabase
    .from("guests")
    .update(updateData)
    .eq("id", session?.user?.guestId);

  if (error) {
    console.error(error);
    throw new Error("Guest could not be updated");
  }
  revalidatePath("/account/profile");
}

//UPDATE RESERVATION........................................................
export async function updateBooking(formData) {
  console.log(formData);

  const session = await auth();
  if (!session) {
    throw new Error("You must be logged in ");
  }

  const bookingId = Number(formData.get("bookingId"));
  const guestbookings = await getBookings(session.user.guestId);
  const guestbookingsId = guestbookings.map((booking) => booking.id);
  if (!guestbookingsId.includes(bookingId)) {
    throw new Error("you are not allowed to update this cabin!");
  }

  const updateData = {
    numGuests: Number(formData.get("numGuests")),
    observation: formData.get("observation"),
  };

  const { error } = await supabase
    .from("bookings")
    .update(updateData)
    .eq("id", bookingId);

  if (error) throw new Error("Booking could not be updated");

  revalidatePath(`/account/reservations`);
  revalidatePath(`/account/reservations/edit/${bookingId}`);
  redirect("/account/reservations");
}

//Reservaion .................................................................
export async function createBooking(bookingData, formData) {
  const session = await auth();
  if (!session) {
    throw new Error("You must be logged in ");
  }

  const newBooking = {
    ...bookingData,
    guestId: session.user.guestId,
    numGuests: Number(formData.get("numGuests")),
    observation: formData.get("observation"),
    extraPrice: 0,
    totalPrice: bookingData.cabinPrice,
    isPaid: false,
    hasBreakfast: false,
    status: "unconfirmed",
  };

  const { error } = await supabase.from("bookings").insert([newBooking]);

  if (error) {
    console.error(error);
    throw new Error("Booking could not be created");
  }

  revalidatePath(`/cabins/${bookingData.cabinId}`);
  redirect("/cabins/thankyou");
}

//DELETE reservation .........................................................
export async function deleteBooking(bookingId) {
  const session = await auth();
  if (!session) {
    throw new Error("You must be logged in ");
  }

  const guestbookings = await getBookings(session.user.guestId);
  const guestbookingsId = guestbookings.map((booking) => booking.id);
  if (!guestbookingsId.includes(bookingId)) {
    throw new Error("you are not allowed to delete this cabin!");
  }

  const { data, error } = await supabase
    .from("bookings")
    .delete()
    .eq("id", bookingId);

  if (error) {
    console.error(error);
    throw new Error("Booking could not be deleted");
  }

  revalidatePath("/account/reservations");
}

export async function SignInAction() {
  await signIn("google", { redirectTo: "/account" });
}

export async function SignOutAction() {
  await signOut({ redirectTo: "/" });
}
