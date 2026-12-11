-- Aapka Aahar Full Database Schema for Supabase (PostgreSQL)

CREATE TABLE audit_logs (
	id SERIAL NOT NULL, 
	event_type VARCHAR(80) NOT NULL, 
	actor_id VARCHAR(50), 
	actor_name VARCHAR(100), 
	entity_type VARCHAR(50) NOT NULL, 
	entity_id VARCHAR(50) NOT NULL, 
	previous_state VARCHAR(50), 
	new_state VARCHAR(50), 
	metadata_json JSON, 
	timestamp TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id)
);

CREATE TABLE indian_states (
	id VARCHAR(50) NOT NULL, 
	name VARCHAR(100) NOT NULL, 
	code VARCHAR(10) NOT NULL, 
	capital VARCHAR(100) NOT NULL, 
	region VARCHAR(50) NOT NULL, 
	population INTEGER NOT NULL, 
	poverty_headcount_pct FLOAT, 
	daily_food_waste_est_tonnes FLOAT, 
	fssai_registered_caterers INTEGER, 
	data_gov_resource_id VARCHAR(150), 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	UNIQUE (name), 
	UNIQUE (code)
);

CREATE TABLE notifications (
	id SERIAL NOT NULL, 
	user_id VARCHAR(50), 
	recipient_role VARCHAR(30), 
	title VARCHAR(150) NOT NULL, 
	message TEXT NOT NULL, 
	priority VARCHAR(20), 
	is_read BOOLEAN, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id)
);

CREATE TABLE organizations (
	id VARCHAR(50) NOT NULL, 
	name VARCHAR(150) NOT NULL, 
	type VARCHAR(50) NOT NULL, 
	verified BOOLEAN, 
	address VARCHAR(255) NOT NULL, 
	state VARCHAR(100), 
	city VARCHAR(100), 
	district VARCHAR(100), 
	pincode VARCHAR(20), 
	latitude FLOAT NOT NULL, 
	longitude FLOAT NOT NULL, 
	service_radius_km FLOAT, 
	capacity_meals INTEGER, 
	contact_phone VARCHAR(30), 
	reliability_score FLOAT, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id)
);

CREATE TABLE indian_cities (
	id VARCHAR(50) NOT NULL, 
	state_id VARCHAR(50) NOT NULL, 
	name VARCHAR(100) NOT NULL, 
	district VARCHAR(100) NOT NULL, 
	tier VARCHAR(20), 
	latitude FLOAT NOT NULL, 
	longitude FLOAT NOT NULL, 
	population INTEGER NOT NULL, 
	daily_surplus_meals_est INTEGER, 
	active_banquet_clusters INTEGER, 
	verified_ngos_count INTEGER, 
	fssai_licensed_venues INTEGER, 
	elevation_meters INTEGER, 
	data_gov_reference VARCHAR(200), 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(state_id) REFERENCES indian_states (id)
);

CREATE TABLE receiver_demands (
	id VARCHAR(50) NOT NULL, 
	receiver_id VARCHAR(50) NOT NULL, 
	demand_meals INTEGER NOT NULL, 
	vegetarian_only BOOLEAN, 
	capacity_meals INTEGER, 
	pickup_available BOOLEAN, 
	has_vehicle BOOLEAN, 
	cold_storage BOOLEAN, 
	is_active BOOLEAN, 
	updated_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(receiver_id) REFERENCES organizations (id)
);

CREATE TABLE users (
	id VARCHAR(50) NOT NULL, 
	name VARCHAR(100) NOT NULL, 
	email VARCHAR(100), 
	phone VARCHAR(30), 
	role VARCHAR(30) NOT NULL, 
	organization_id VARCHAR(50), 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	UNIQUE (email), 
	FOREIGN KEY(organization_id) REFERENCES organizations (id)
);

CREATE TABLE venues (
	id VARCHAR(50) NOT NULL, 
	organization_id VARCHAR(50) NOT NULL, 
	name VARCHAR(150) NOT NULL, 
	address VARCHAR(255) NOT NULL, 
	state VARCHAR(100), 
	city VARCHAR(100), 
	district VARCHAR(100), 
	pincode VARCHAR(20), 
	latitude FLOAT NOT NULL, 
	longitude FLOAT NOT NULL, 
	contact_person VARCHAR(100), 
	phone VARCHAR(30), 
	PRIMARY KEY (id), 
	FOREIGN KEY(organization_id) REFERENCES organizations (id)
);

CREATE TABLE events (
	id VARCHAR(50) NOT NULL, 
	donor_id VARCHAR(50) NOT NULL, 
	venue_id VARCHAR(50), 
	event_name VARCHAR(150) NOT NULL, 
	event_type VARCHAR(50), 
	expected_guests INTEGER, 
	actual_guests INTEGER, 
	start_time TIMESTAMP WITHOUT TIME ZONE, 
	expected_end_time TIMESTAMP WITHOUT TIME ZONE, 
	menu_description TEXT, 
	food_prepared_meals INTEGER, 
	status VARCHAR(30), 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(donor_id) REFERENCES organizations (id), 
	FOREIGN KEY(venue_id) REFERENCES venues (id)
);

CREATE TABLE volunteers (
	id VARCHAR(50) NOT NULL, 
	user_id VARCHAR(50), 
	name VARCHAR(100) NOT NULL, 
	phone VARCHAR(30) NOT NULL, 
	vehicle_type VARCHAR(50), 
	vehicle_capacity_meals INTEGER, 
	is_available BOOLEAN, 
	current_latitude FLOAT, 
	current_longitude FLOAT, 
	reliability_score FLOAT, 
	rating FLOAT, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id)
);

CREATE TABLE food_batches (
	id VARCHAR(50) NOT NULL, 
	event_id VARCHAR(50), 
	donor_id VARCHAR(50) NOT NULL, 
	food_name VARCHAR(200) NOT NULL, 
	food_category VARCHAR(50), 
	vegetarian BOOLEAN, 
	estimated_meals INTEGER NOT NULL, 
	actual_meals INTEGER, 
	prepared_at TIMESTAMP WITHOUT TIME ZONE, 
	reported_at TIMESTAMP WITHOUT TIME ZONE, 
	ready_at TIMESTAMP WITHOUT TIME ZONE, 
	rescue_deadline TIMESTAMP WITHOUT TIME ZONE NOT NULL, 
	status VARCHAR(40), 
	urgency VARCHAR(20), 
	qr_token VARCHAR(100), 
	confidence_score FLOAT, 
	source_channel VARCHAR(30), 
	input_text TEXT, 
	extraction_metadata JSON, 
	safety_status VARCHAR(40), 
	safety_notes TEXT, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	updated_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(event_id) REFERENCES events (id), 
	FOREIGN KEY(donor_id) REFERENCES organizations (id), 
	UNIQUE (qr_token)
);

CREATE TABLE vehicles (
	id VARCHAR(50) NOT NULL, 
	volunteer_id VARCHAR(50), 
	vehicle_type VARCHAR(50), 
	license_plate VARCHAR(30) NOT NULL, 
	max_meals_capacity INTEGER, 
	has_insulated_box BOOLEAN, 
	PRIMARY KEY (id), 
	FOREIGN KEY(volunteer_id) REFERENCES volunteers (id)
);

CREATE TABLE food_items (
	id SERIAL NOT NULL, 
	batch_id VARCHAR(50) NOT NULL, 
	name VARCHAR(150) NOT NULL, 
	estimated_meals INTEGER, 
	tray_count INTEGER, 
	fullness_percentage FLOAT, 
	is_veg BOOLEAN, 
	confidence FLOAT, 
	PRIMARY KEY (id), 
	FOREIGN KEY(batch_id) REFERENCES food_batches (id)
);

CREATE TABLE food_passports (
	id VARCHAR(50) NOT NULL, 
	batch_id VARCHAR(50) NOT NULL, 
	token VARCHAR(100) NOT NULL, 
	qr_data TEXT NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	pickup_verified_at TIMESTAMP WITHOUT TIME ZONE, 
	delivery_verified_at TIMESTAMP WITHOUT TIME ZONE, 
	is_consumed BOOLEAN, 
	is_valid BOOLEAN, 
	PRIMARY KEY (id), 
	UNIQUE (batch_id), 
	FOREIGN KEY(batch_id) REFERENCES food_batches (id), 
	UNIQUE (token)
);

CREATE TABLE matches (
	id VARCHAR(50) NOT NULL, 
	batch_id VARCHAR(50) NOT NULL, 
	receiver_id VARCHAR(50) NOT NULL, 
	match_score FLOAT NOT NULL, 
	distance_km FLOAT NOT NULL, 
	demand_score FLOAT, 
	distance_score FLOAT, 
	capacity_score FLOAT, 
	compatibility_score FLOAT, 
	urgency_score FLOAT, 
	vehicle_score FLOAT, 
	reliability_score FLOAT, 
	status VARCHAR(30), 
	decline_reason VARCHAR(200), 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(batch_id) REFERENCES food_batches (id), 
	FOREIGN KEY(receiver_id) REFERENCES organizations (id)
);

CREATE TABLE temperature_records (
	id SERIAL NOT NULL, 
	batch_id VARCHAR(50) NOT NULL, 
	device_id VARCHAR(50), 
	sensor_type VARCHAR(50), 
	temperature_celsius FLOAT NOT NULL, 
	is_safe_zone BOOLEAN, 
	timestamp TIMESTAMP WITHOUT TIME ZONE, 
	is_simulated BOOLEAN, 
	PRIMARY KEY (id), 
	FOREIGN KEY(batch_id) REFERENCES food_batches (id)
);

CREATE TABLE allocations (
	id VARCHAR(50) NOT NULL, 
	batch_id VARCHAR(50) NOT NULL, 
	receiver_id VARCHAR(50) NOT NULL, 
	match_id VARCHAR(50), 
	allocated_meals INTEGER NOT NULL, 
	status VARCHAR(30), 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(batch_id) REFERENCES food_batches (id), 
	FOREIGN KEY(receiver_id) REFERENCES organizations (id), 
	FOREIGN KEY(match_id) REFERENCES matches (id)
);

CREATE TABLE dispatches (
	id VARCHAR(50) NOT NULL, 
	match_id VARCHAR(50), 
	batch_id VARCHAR(50) NOT NULL, 
	volunteer_id VARCHAR(50) NOT NULL, 
	vehicle_id VARCHAR(50), 
	pickup_eta_minutes INTEGER, 
	pickup_at TIMESTAMP WITHOUT TIME ZONE, 
	delivery_eta_minutes INTEGER, 
	delivery_at TIMESTAMP WITHOUT TIME ZONE, 
	status VARCHAR(40), 
	notes TEXT, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	updated_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(match_id) REFERENCES matches (id), 
	FOREIGN KEY(batch_id) REFERENCES food_batches (id), 
	FOREIGN KEY(volunteer_id) REFERENCES volunteers (id), 
	FOREIGN KEY(vehicle_id) REFERENCES vehicles (id)
);

CREATE TABLE qr_scans (
	id SERIAL NOT NULL, 
	passport_id VARCHAR(50) NOT NULL, 
	batch_id VARCHAR(50) NOT NULL, 
	scanned_by VARCHAR(100) NOT NULL, 
	scan_type VARCHAR(30) NOT NULL, 
	scanned_at TIMESTAMP WITHOUT TIME ZONE, 
	latitude FLOAT, 
	longitude FLOAT, 
	verification_result VARCHAR(30), 
	notes VARCHAR(255), 
	PRIMARY KEY (id), 
	FOREIGN KEY(passport_id) REFERENCES food_passports (id)
);

CREATE TABLE routes (
	id VARCHAR(50) NOT NULL, 
	dispatch_id VARCHAR(50) NOT NULL, 
	origin_name VARCHAR(150) NOT NULL, 
	origin_lat FLOAT NOT NULL, 
	origin_lng FLOAT NOT NULL, 
	destination_name VARCHAR(150) NOT NULL, 
	destination_lat FLOAT NOT NULL, 
	destination_lng FLOAT NOT NULL, 
	total_distance_km FLOAT NOT NULL, 
	total_duration_minutes INTEGER NOT NULL, 
	waypoints JSON, 
	status VARCHAR(30), 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(dispatch_id) REFERENCES dispatches (id)
);

