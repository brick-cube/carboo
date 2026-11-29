export function TripDetail(props: TripDetailProps) {
    // Fetch trip
    // Manage selected seats
    // Manage passenger count
    // Calculate fare
    // Handle seat hold
    // Handle Stripe checkout

    return (
        <div className="container max-w-7xl py-8 pb-16">
            <TripHeader trip={trip} />

            <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_370px]">
                <div className="space-y-6">
                    <PassengerSelector
                        count={passengerCount}
                        onChange={changePassengerCount}
                    />

                    <VehicleSeatMap
                        seats={trip.vehicle.seats}
                        selected={selected}
                        onToggle={toggleSeat}
                    />

                    <SelectedSeats
                        seats={selectedSeats}
                    />

                    <PassengerDetailsForm
                        name={name}
                        email={email}
                        phone={phone}
                        onNameChange={setName}
                        onEmailChange={setEmail}
                        onPhoneChange={setPhone}
                    />
                </div>

                <BookingSummary
                    trip={trip}
                    total={total}
                    selectedCount={selected.length}
                    passengerCount={passengerCount}
                    onSubmit={submitBooking}
                    hold={hold}
                    onPay={pay}
                    busy={busy}
                />
            </div>
        </div>
    );
}