import { UserModalTab } from "@/components/common/UserModal/UserModal"
import { atom } from "jotai"
import { GameType } from "./common"

export type UIAtom = {
    userModalOpen: boolean,
    userModalTab: UserModalTab,
    gameActive: GameType | null,
    isPlaying: boolean,
    feedbackModalOpen: boolean,
}

export const uiAtom = atom<UIAtom>({
    userModalOpen: false,
    userModalTab: UserModalTab.PROFILE,
    gameActive: null,
    isPlaying: false,
    feedbackModalOpen: false,
})
