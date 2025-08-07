import csv
import uuid
import random
from datetime import datetime, timedelta

random.seed(str(datetime.now()))

# Generate test data for User
def generate_user_data(count=10):
    with open('user_test_data.csv', 'w', newline='') as file:
        writer = csv.writer(file)
        writer.writerow(['username', 'email', 'first_name', 'last_name',
                         'organization_type', 'organization_name'])

        org_types = ['government', 'academia', 'company']
        org_names = ['UNC Charlotte', 'City of Charlotte', 'IBM', 'Microsoft',
                     'Duke University', 'NC State']

        for i in range(count):
            username = f"user{i}"
            email = f"user{i}@example.com"
            first_name = f"First{i}"
            last_name = f"Last{i}"
            org_type = random.choice(org_types)
            org_name = random.choice(org_names)

            writer.writerow([username, email, first_name, last_name, org_type, org_name])


# Generate test data for Core
def generate_core_data(count=50):
    with open('core_test_data.csv', 'w', newline='') as file:
        writer = csv.writer(file)
        writer.writerow(['timestamp', 'ap_id', 'device_id', 'action_type'])

        ap_ids = [f"AP_{i:03d}_BUILDING_{chr(65 + i % 5)}" for i in range(10)]
        device_ids = [f"00:1A:2B:3C:{i:02X}:{j:02X}" for i in range(5) for j in range(5)]
        action_types = ['connection', 'connection_lost', 'detection', 'detection_lost']

        # Start time: 24 hours ago
        start_time = datetime.now() - timedelta(days=1)

        for i in range(count):
            # Random timestamp within the last 24 hours
            random_minutes = random.randint(0, 24 * 60)
            timestamp = (start_time + timedelta(minutes=random_minutes)).strftime('%Y-%m-%d %H:%M:%S')

            ap_id = random.choice(ap_ids)
            device_id = random.choice(device_ids)
            action_type = random.choice(action_types)

            writer.writerow([timestamp, ap_id, device_id, action_type])


# Generate test data for GeoSpecial
def generate_geo_data(count=10):
    with open('geo_test_data.csv', 'w', newline='') as file:
        writer = csv.writer(file)
        writer.writerow(['ap_id', 'ap_coordinate', 'location_geo_information',
                         'location_geo_type', 'location_feature', 'location_id'])

        ap_ids = [f"AP_{i:03d}_BUILDING_{chr(65 + i % 5)}" for i in range(count)]
        location_types = ['office_building', 'shopping_mall', 'parking_lot',
                          'public_transit', 'academic_building']

        for i in range(count):
            ap_id = ap_ids[i]

            # Generate random coordinates near Charlotte (around 35.2271, -80.8431)
            lat = 35.2271 + (random.random() - 0.5) * 0.1
            lng = -80.8431 + (random.random() - 0.5) * 0.1
            ap_coordinate = f"{lat:.7f},{lng:.7f}"

            # Generate WKT point
            location_geo_information = f"POINT({lng:.7f} {lat:.7f})"

            location_type = random.choice(location_types)
            location_feature = f"Floor {random.randint(1, 5)}, Room {random.randint(100, 599)}"
            location_id = f"LOC_{uuid.uuid4().hex[:8].upper()}"

            writer.writerow([ap_id, ap_coordinate, location_geo_information,
                             location_type, location_feature, location_id])


# Generate all test data
def generate_all_test_data():
    generate_user_data()
    generate_core_data()
    generate_geo_data()
    print("Test data generated successfully.")


if __name__ == "__main__":
    generate_all_test_data()