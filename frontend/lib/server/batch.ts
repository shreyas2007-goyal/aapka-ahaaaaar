import { one } from "./db";
import { secondsRemaining } from "./db";

// Port of surplus.format_batch_response (FoodBatchResponse shape).
export async function formatBatch(batch: any): Promise<any> {
  const donor = batch.donor_name
    ? { name: batch.donor_name }
    : await one(`SELECT name FROM organizations WHERE id = $1`, [batch.donor_id]);
  const donorName = donor ? donor.name : "Banquet Donor";

  return {
    id: batch.id,
    donor_id: batch.donor_id,
    donor_name: donorName,
    food_name: batch.food_name,
    food_category: batch.food_category,
    vegetarian: batch.vegetarian,
    estimated_meals: batch.estimated_meals,
    actual_meals: batch.actual_meals ?? null,
    reported_at: batch.reported_at,
    ready_at: batch.ready_at,
    rescue_deadline: batch.rescue_deadline,
    seconds_remaining: secondsRemaining(batch.rescue_deadline),
    status: batch.status,
    urgency: batch.urgency,
    qr_token: batch.qr_token ?? null,
    confidence_score: batch.confidence_score,
    safety_status: batch.safety_status,
    source_channel: batch.source_channel,
    created_at: batch.created_at,
  };
}
