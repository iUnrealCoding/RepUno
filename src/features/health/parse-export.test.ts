import { appleDate, parseHealthXml } from './parse-export';

describe('Apple Health export', () => {
  it('keeps workouts, weight, sleep, and steps', () => {
    const xml = `
      <Record type="HKQuantityTypeIdentifierBodyMass" unit="kg" startDate="2024-01-02 08:00:00 +0100" endDate="2024-01-02 08:00:00 +0100" value="80"/>
      <Record type="HKQuantityTypeIdentifierStepCount" unit="count" startDate="2024-01-02 00:00:00 +0000" endDate="2024-01-02 23:59:00 +0000" value="4200"/>
      <Record type="HKCategoryTypeIdentifierSleepAnalysis" value="HKCategoryValueSleepAnalysisAsleepCore" startDate="2024-01-01 23:00:00 +0000" endDate="2024-01-02 06:00:00 +0000"/>
      <Workout workoutActivityType="HKWorkoutActivityTypeRunning" duration="30" startDate="2024-01-02 18:00:00 +0000" endDate="2024-01-02 18:30:00 +0000"/>
      <Record type="HKQuantityTypeIdentifierHeartRate" startDate="2024-01-02 18:00:00 +0000" value="140"/>
    `;
    const samples = parseHealthXml(xml);
    expect(samples.map((sample) => sample.kind).sort()).toEqual(['sleep', 'steps', 'weight', 'workout']);
    expect(samples.find((sample) => sample.kind === 'weight')?.value).toBe(80);
    expect(samples.find((sample) => sample.kind === 'workout')?.value).toBe(30);
    expect(appleDate('not a date')).toBeNull();
  });
});
