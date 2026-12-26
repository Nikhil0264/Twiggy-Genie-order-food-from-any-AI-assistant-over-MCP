
type DeliveryEtaInput = {
  restaurantLatitude: number | null;
  restaurantLongitude: number | null;
  userLatitude: number | null;
  userLongitude: number | null;
  preparationTimes: number[];
};

const AVERAGE_SPEED_KMPH = 25;
const ROAD_DISTANCE_FACTOR = 1.3;

function calculateDistanceKm(
  latitude1: number,
  longitude1: number,
  latitude2: number,
  longitude2: number
): number {
  const earthRadiusKm = 6371;

  const toRadians = (degrees: number) =>
    (degrees * Math.PI) / 180;

  const dLatitude = toRadians(latitude2 - latitude1);
  const dLongitude = toRadians(longitude2 - longitude1);

  const a =
    Math.sin(dLatitude / 2) ** 2 +
    Math.cos(toRadians(latitude1)) *
      Math.cos(toRadians(latitude2)) *
      Math.sin(dLongitude / 2) ** 2;

  const centralAngle =
    2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return earthRadiusKm * centralAngle;
}

export function calculateEstimatedDeliveryMinutes(
  input: DeliveryEtaInput
): number | null {
  const {
    restaurantLatitude,
    restaurantLongitude,
    userLatitude,
    userLongitude,
    preparationTimes,
  } = input;

  if (
    restaurantLatitude === null ||
    restaurantLongitude === null ||
    userLatitude === null ||
    userLongitude === null ||
    preparationTimes.length === 0
  ) {
    return null;
  }

  const coordinates = [
    restaurantLatitude,
    restaurantLongitude,
    userLatitude,
    userLongitude,
  ];

  if (
    !coordinates.every(Number.isFinite) ||
    restaurantLatitude < -90 ||
    restaurantLatitude > 90 ||
    userLatitude < -90 ||
    userLatitude > 90 ||
    restaurantLongitude < -180 ||
    restaurantLongitude > 180 ||
    userLongitude < -180 ||
    userLongitude > 180 ||
    !preparationTimes.every(
      (time) => Number.isFinite(time) && time >= 0
    )
  ) {
    return null;
  }

  const preparationMinutes = Math.max(...preparationTimes);

  const straightDistanceKm = calculateDistanceKm(
    restaurantLatitude,
    restaurantLongitude,
    userLatitude,
    userLongitude
  );

  const estimatedRoadDistanceKm =
    straightDistanceKm * ROAD_DISTANCE_FACTOR;

  const travelMinutes = Math.ceil(
    (estimatedRoadDistanceKm / AVERAGE_SPEED_KMPH) * 60
  );

  return preparationMinutes + travelMinutes;
}
