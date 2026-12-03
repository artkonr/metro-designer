export type Point = { x: number; y: number }

export type Viewport = { x: number; y: number; scale: number }

export type Tool = 'select' | 'station' | 'waypoint' | 'frame'

export type LineStyle = 'solid' | 'dashed' | 'dotted' | 'hollow'

export type LineNamingPattern =
  | { kind: 'alphabet' }
  | { kind: 'numbered'; prefix: string }
  | { kind: 'simple' }

export type StationIcon = 'train' | 'bus' | 'plane' | 'ship'
export type StationKind = 'waypoint' | 'station'
export type LineStation = { id: string; ord: number }

export type StationDragState = { type: 'station' | 'label'; id: string; offset: Point }

export type DragEditState =
  | StationDragState
  | { type: 'line-label'; id: string; offset: Point; group?: boolean }

export type DragState =
  | DragEditState
  | { type: 'pan'; start: Point; viewport: Viewport }
  | null

export type Station = {
  id: string
  name: string
  kind: StationKind
  interchangeStyle?: 'regular' | 'converging'
  x: number
  y: number
  labelOffset: Point
  labelAngle?: number
  modes: StationIcon[]
}

export type MetroLine = {
  id: string
  name?: string
  color: string
  style?: LineStyle
  lineGroupId?: string
  ord?: number
  stations: LineStation[]
  loop?: boolean
  deletedConnections?: string[]
}

export type LineGroup = {
  id: string
  name: string
  style: LineStyle
  namingPattern: LineNamingPattern
  ephemeral?: boolean
}

export type MetroMap = {
  version: 1
  title: string
  stations: Station[]
  lines: MetroLine[]
  lineGroups?: LineGroup[]
  manualInterchanges?: Interchange[]
  termini?: TerminusLabelOffset[]
}

export type Interchange = {
  id: string
  stations: { id: string; showName: boolean }[]
}

export type TerminusLabelOffset = {
  id: string
  stationId: string
  labelOffset: Point
  lines: { id: string }[]
}

export type LineEndpointLabel = {
  key: string
  groupKey: string
  group: boolean
  station: Station
  label: string
  center: Point
  width: number
  height: number
  color: string
}

export type RouteTransfer = {
  stationId: string
  type: 'junction' | 'interchange'
}

export type RouteAnalysis = {
  fromId: string
  toId: string
  changes: number
  lineIds: string[]
  transfers: RouteTransfer[]
}

export type SelectedConnection = {
  lineId: string
  startId: string
  endId: string
}

export type FrameSelection = {
  start: Point
  end: Point
}
