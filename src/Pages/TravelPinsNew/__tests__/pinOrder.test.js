import {sortPins} from '../utils/pinOrder'
import {buildPinSections} from '../utils/pinSections'

const pin = (id, fields = {}) => ({
    id,
    title: `Pin ${id}`,
    visited_at: '2027-04-01',
    recorded_at: null,
    day_order: null,
    travel_trip: null,
    created_at: `2027-04-01T00:00:0${id % 10}Z`,
    ...fields,
})

const ids = (pins) => pins.map((p) => p.id)

describe('同一個造訪日期的先後(決策 24vsz-1 第 7、22 點)', () => {
    it('有時間的在前、由早到晚;沒有時間的排在當天最後、彼此照建立的先後', () => {
        const pins = [
            pin(1, {created_at: '2027-04-01T09:00:00Z'}),
            pin(2, {recorded_at: '2027-04-01T15:00:00Z'}),
            pin(3, {created_at: '2027-04-01T08:00:00Z'}),
            pin(4, {recorded_at: '2027-04-01T06:30:00Z'}),
        ]

        expect(ids(sortPins(pins))).toEqual([4, 2, 3, 1])
    })

    it('給了手動順序時照手動順序,不管記下來的時間', () => {
        const pins = [
            pin(1, {recorded_at: '2027-04-01T06:00:00Z', day_order: 3}),
            pin(2, {recorded_at: '2027-04-01T07:00:00Z', day_order: 1}),
            pin(3, {day_order: 2}),
            pin(4, {recorded_at: '2027-04-01T05:00:00Z', day_order: 4}),
        ]

        expect(ids(sortPins(pins))).toEqual([2, 3, 1, 4])
    })

    it('同一天有排過的與沒排過的:排過的在前,沒排過的照時間接在後面', () => {
        const pins = [
            pin(1, {recorded_at: '2027-04-01T05:00:00Z'}),
            pin(2, {day_order: 2}),
            pin(3, {day_order: 1}),
        ]

        expect(ids(sortPins(pins))).toEqual([3, 2, 1])
    })

    it('跨天照造訪日期由早到晚,手動順序只在同一天裡比', () => {
        const pins = [
            pin(1, {visited_at: '2027-04-02', day_order: 1}),
            pin(2, {visited_at: '2027-04-01', day_order: 5}),
        ]

        expect(ids(sortPins(pins))).toEqual([2, 1])
    })
})

describe('清單照旅程分段(決策 24vsz-1 第 21 點)', () => {
    const KYOTO = {id: 10, name: '京都', started_on: '2027-04-01', ended_on: '2027-04-03'}
    const TOKYO = {id: 11, name: '東京', started_on: '2026-10-05', ended_on: '2026-10-06'}

    it('段的順序由各自最晚的造訪日期由新到舊,不屬於任何一趟的點照年份與旅程穿插', () => {
        const pins = [
            pin(1, {visited_at: '2027-04-03', travel_trip: {id: 10, name: '京都'}}),
            pin(2, {visited_at: '2027-04-01', travel_trip: {id: 10, name: '京都'}}),
            pin(3, {visited_at: '2026-10-06', travel_trip: {id: 11, name: '東京'}}),
            pin(4, {visited_at: '2026-12-25'}),
            pin(5, {visited_at: '2025-03-01'}),
        ]

        const sections = buildPinSections(pins, [KYOTO, TOKYO])

        expect(sections.map((s) => s.key)).toEqual(['trip-10', 'year-2026', 'trip-11', 'year-2025'])
        expect(sections[0]).toMatchObject({kind: 'trip', trip: KYOTO})
        expect(sections[1]).toMatchObject({kind: 'year', year: '2026'})
        expect(ids(sections[0].pins)).toEqual([2, 1])
    })

    it('旅程清單還沒回來時,段標題用點上帶的旅程名、起訖由點算', () => {
        const pins = [
            pin(1, {visited_at: '2027-04-03', travel_trip: {id: 10, name: '京都'}}),
            pin(2, {visited_at: '2027-04-01', travel_trip: {id: 10, name: '京都'}}),
        ]

        const [section] = buildPinSections(pins, [])

        expect(section.trip).toEqual({id: 10, name: '京都', started_on: '2027-04-01', ended_on: '2027-04-03'})
    })

    it('沒有點的旅程不成段', () => {
        expect(buildPinSections([], [KYOTO])).toEqual([])
    })
})
