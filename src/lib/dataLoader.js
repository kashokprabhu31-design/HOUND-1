import saturdayData  from '../../sample-data/rex-saturday-2026-04-25.json'
import mondayData    from '../../sample-data/rex-monday-2026-04-27.json'
import tuesdayData   from '../../sample-data/rex-tuesday-2026-04-28.json'
import wednesdayData from '../../sample-data/rex-wednesday-2026-04-29.json'

const DATA_MAP = {
  saturday:  saturdayData,
  monday:    mondayData,
  tuesday:   tuesdayData,
  wednesday: wednesdayData,
}

export function loadDogDay(dayKey) {
  return DATA_MAP[dayKey] ?? tuesdayData
}
