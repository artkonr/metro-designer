import { fireEvent, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { initialMap } from '../domain/map'
import type { LineGroup, MetroLine, MetroMap, Station } from '../domain/types'
import { Inspector } from './Inspector'

vi.mock('../canvas/drawing', () => ({
  iconGlyph: () => 'icon',
  readableText: () => '#fff',
}))

function renderInspector(overrides: Partial<Parameters<typeof Inspector>[0]> = {}) {
  let currentMap: MetroMap = structuredClone(initialMap)
  const updateMap = (updater: (map: MetroMap) => MetroMap) => {
    currentMap = updater(currentMap)
  }
  const props: Parameters<typeof Inspector>[0] = {
    station: undefined,
    stations: currentMap.stations,
    manualInterchanges: [],
    selectedStationIds: [],
    interchangeAnchorId: null,
    onStartManualInterchange: vi.fn(),
    line: undefined,
    group: undefined,
    lineGroups: currentMap.lineGroups ?? [],
    lines: currentMap.lines,
    placementLineId: null,
    selectedConnection: null,
    isInterchange: false,
    updateMap,
    onDelete: vi.fn(),
    onDeleteGroup: vi.fn(),
    onDeleteConnection: vi.fn(),
    onSelectLine: vi.fn(),
    onSelectPlacementLine: vi.fn(),
    onLineNameEnter: vi.fn(),
    stationNameInputRef: createRef<HTMLTextAreaElement>(),
    lineNameInputRef: createRef<HTMLTextAreaElement>(),
    groupNameInputRef: createRef<HTMLInputElement>(),
    stationLineSelectRef: createRef<HTMLInputElement>(),
    lineGroupSelectRef: createRef<HTMLButtonElement>(),
    lineStyleSelectRef: createRef<HTMLButtonElement>(),
    ...overrides,
  }
  const view = render(<Inspector {...props} />)
  return { ...view, getMap: () => currentMap, updateMap, props }
}

describe('Inspector', () => {
  it('renders the empty state when nothing is selected', () => {
    renderInspector()
    expect(screen.getByText('Select a station or line to edit its properties.')).toBeInTheDocument()
  })

  it('hides stored newlines in station and line editor values', () => {
    const station = { ...initialMap.stations[0], name: 'Central\nStation' }
    const line = { ...initialMap.lines[0], name: 'Blue\nLine' }
    const stationView = renderInspector({ station })
    expect(screen.getByRole('textbox')).toHaveValue('Central Station')
    stationView.unmount()
    renderInspector({ line })
    expect(screen.getByRole('textbox')).toHaveValue('Blue Line')
  })

  it('preserves a station newline when visible text is edited', () => {
    const station = { ...initialMap.stations[0], name: 'Central\nStation' }
    const { getMap, updateMap } = renderInspector({ station })
    updateMap((map) => ({
      ...map,
      stations: map.stations.map((item) => item.id === station.id ? station : item),
    }))

    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Central XStation' } })

    expect(getMap().stations.find((item) => item.id === station.id)?.name).toBe('Central\nXStation')
  })

  it('edits station details and station actions', () => {
    const station = initialMap.stations[0]
    const onStartManualInterchange = vi.fn()
    const onSelectLine = vi.fn()
    const { getMap } = renderInspector({
      station,
      selectedStationIds: ['s1'],
      manualInterchanges: [{ id: 'i1', stations: [{ id: 's1', showName: true }, { id: 's3', showName: false }] }],
      onStartManualInterchange,
      onSelectLine,
    })

    const name = screen.getByRole('textbox')
    fireEvent.change(name, { target: { value: 'Central Park' } })
    expect(getMap().stations.find((item) => item.id === 's1')?.name).toBe('Central Park')

    fireEvent.click(screen.getByRole('button', { name: 'Airport' }))
    fireEvent.click(screen.getByRole('button', { name: 'Rail station' }))
    expect(getMap().stations.find((item) => item.id === 's1')?.modes).toEqual(['plane', 'train'])
    fireEvent.click(screen.getByRole('button', { name: 'Airport' }))
    expect(getMap().stations.find((item) => item.id === 's1')?.modes).toEqual(['train'])
    fireEvent.click(screen.getByRole('button', { name: 'Junction' }))
    expect(getMap().stations.find((item) => item.id === 's1')?.interchangeStyle).toBe('converging')
    fireEvent.click(screen.getByRole('button', { name: 'Interchange' }))
    expect(onStartManualInterchange).toHaveBeenCalledOnce()

    fireEvent.click(screen.getByRole('button', { name: 'Blue Line' }))
    expect(onSelectLine).toHaveBeenCalledWith('l1')
    fireEvent.click(screen.getByRole('button', { name: 'Remove Blue Line connection' }))
    expect(getMap().lines.find((line) => line.id === 'l1')?.stations).not.toContainEqual(expect.objectContaining({ id: 's1' }))
    fireEvent.click(screen.getByRole('button', { name: 'Remove interchange connection' }))
    expect(getMap().manualInterchanges).toEqual([])
  })

  it('inserts a newline into a station name with Shift+Enter', () => {
    const station = { ...initialMap.stations[0], name: 'Central Harbor' }
    const { getMap } = renderInspector({ station })
    const name = screen.getByRole('textbox')
    Object.defineProperty(name, 'value', { configurable: true, value: 'Central Harbor' })
    Object.defineProperty(name, 'selectionStart', { configurable: true, value: 14 })
    Object.defineProperty(name, 'selectionEnd', { configurable: true, value: 14 })

    fireEvent.keyDown(name, { key: 'Enter', shiftKey: true })

    expect(getMap().stations.find((item) => item.id === station.id)?.name).toBe('Central Harbor\n')
  })

  it('marks edited line names and stores explicit line styles', () => {
    const line = initialMap.lines[0]
    const { getMap } = renderInspector({ line })

    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Express' } })
    expect(getMap().lines.find((item) => item.id === line.id)).toMatchObject({ name: 'Express' })

    fireEvent.click(screen.getByRole('button', { name: 'Reset to group naming' }))
    expect(getMap().lines.find((item) => item.id === line.id)?.name).toBe('Line 1')

    fireEvent.click(screen.getByRole('button', { name: /Solid/ }))
    fireEvent.click(screen.getByRole('option', { name: 'Hollow' }))
    expect(getMap().lines.find((item) => item.id === line.id)).toMatchObject({ style: 'hollow' })

    fireEvent.click(screen.getByRole('checkbox', { name: 'Loop line' }))
    expect(getMap().lines.find((item) => item.id === line.id)?.loop).toBe(true)
  })

  it('clears an explicit line style with the group default option', () => {
    const line = { ...initialMap.lines[0], style: 'hollow' as const }
    const { getMap } = renderInspector({ line })

    fireEvent.click(screen.getByRole('button', { name: /Hollow/ }))
    fireEvent.click(screen.getByRole('option', { name: 'Group default' }))

    expect(getMap().lines.find((item) => item.id === line.id)?.style).toBeUndefined()
  })

  it('inserts a newline into a line name with Shift+Enter', () => {
    const line = { ...initialMap.lines[0], name: 'Blue Express' }
    const { getMap } = renderInspector({ line })
    const name = screen.getByRole('textbox')
    Object.defineProperty(name, 'value', { configurable: true, value: 'Blue Express' })
    Object.defineProperty(name, 'selectionStart', { configurable: true, value: 12 })
    Object.defineProperty(name, 'selectionEnd', { configurable: true, value: 12 })

    fireEvent.keyDown(name, { key: 'Enter', shiftKey: true })

    expect(getMap().lines.find((item) => item.id === line.id)).toMatchObject({
      name: 'Blue Express\n',
    })
  })

  it('edits group naming and propagates the selected default style', () => {
    const group = initialMap.lineGroups![0]
    const lines: MetroLine[] = initialMap.lines.map(({ style: _style, name: _name, ...line }) => line)
    const editableGroup: LineGroup = { ...group, namingPattern: { kind: 'simple' } }
    const { getMap, updateMap } = renderInspector({ group: editableGroup, lines, lineGroups: [editableGroup] })
    updateMap((map) => ({ ...map, lines }))

    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Regional' } })
    expect(getMap().lineGroups?.[0].name).toBe('Regional')
    fireEvent.click(screen.getByRole('button', { name: /Solid/ }))
    fireEvent.click(screen.getByRole('option', { name: 'Dashed' }))
    expect(getMap().lineGroups?.[0].style).toBe('dashed')
    expect(getMap().lines.every((line) => line.style === undefined)).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: /Simple/ }))
    fireEvent.click(screen.getByRole('option', { name: 'Numbered' }))
    expect(getMap().lines[0].name).toBeUndefined()
    expect(getMap().lineGroups?.[0].namingPattern).toEqual({ kind: 'numbered', prefix: '' })
  })
})
