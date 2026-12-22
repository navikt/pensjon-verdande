export type EkskluderteSakerResponse = {
  ekskluderteSaker: EkskludertSak[]
}
export type EkskludertSak = {
  sakId: string
  kommentar: string | undefined
}

export type StartBatchResponse = {
  behandlingId: number
}

export type UtplukketSakerResponse = {
  utplukketSaker: GydiggjoringUtplukketSak[]
}

export type GydiggjoringUtplukketSak = {
  sakId: string
  grunnlagType: string | undefined
}
