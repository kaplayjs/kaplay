import type { SoundData } from "../assets/sound";
import { _k } from "../shared";
import { playSound, type SoundPlay, type SoundPlayOpt } from "./play";
import { type MusicPlay, type MusicPlayOpt, playMusic } from "./playMusic";

/**
 * Audio channel that allows the user to play, control and mix independent audios at the same time.
 *
 * @group Audio
 * @since v4000.0
 */
export type AudioChannel = {
    /**
     * Channel name, e.g. "sfx" or "music"
     */
    name: string;
    /**
     * The AudioNode this channel's sounds are routed through. It's the same as the one passed in {@link `playSound`}
     */
    node: GainNode;
    /**
     * Volume of audios in the channel. 1.0 means full volume, 0.5 means half volume.
     */
    volume: number;
    /**
     * Mute this channel (and everything routed through it).
     */
    muted: boolean;
    /**
     * The parent of this channel.
     */
    parent?: AudioChannel;
    /**
     * All the sub-channels that exist on this channel
     */
    readonly children: AudioChannel[];
    /**
     * A ReadonlySet that contains all of the audios on this channel, they get cleared when they end.
     */
    readonly audios: ReadonlySet<SoundPlay | MusicPlay>;
    /**
     * The gain node for that channel.
     */
    readonly gainNode: GainNode;
    /**
     * The audio context for that channel.
     */
    readonly ctx: AudioContext;
    /**
     * Pauses all sounds in the channel.
     */
    pauseAll(): void;
    /**
     * Resumes all sounds in the channel.
     */
    resumeAll(): void;
    /**
     * Adds an audio to this channel.
     * @param audio The audio to add to the channel.
     */
    addAudio(audio: SoundPlay | MusicPlay): void;
    /**
     *  Removes a specific audio from this channel.
     *  @param audio The audio to remove from this channel.
     */
    clearAudio(audio: SoundPlay | MusicPlay): void;
    /**
     * Removes all of the audios in this channel.
     */
    clearAll(): void;
    /**
     * Runs `stop()` on all of the audios in this channel. Meaning it will restart and pause all of them.
     */
    stopAll(): void;
    /**
     * Play a sound through this channel. Thin wrapper of {@link playSound `playSound()` } using the same gain node as this channel.
     * @returns A {@link SoundPlay `SoundPlay`}.
     */
    playSound(
        src: string | SoundData,
        opt?: SoundPlayOpt & {
            /** Wheter the sound should get cleared from the AudioChannel when it ends. */
            clearOnEnd?: boolean;
        },
    ): SoundPlay;
    /**
     * Play a "music" through this channel. Thin wrapper of {@link playMusic `playMusic()` } using the same gain node as this channel.
     * @returns A {@link MusicPlay `MusicPlay`}.
     */
    playMusic(
        src: string,
        opt?: MusicPlayOpt & {
            /** Wheter the music should get cleared from the AudioChannel when it ends. */
            clearOnEnd?: boolean;
        },
    ): MusicPlay;
    /**
     * Lowers the volume in a duration of time.
     *
     * @param newVolume - The new volume.
     * @param duration - How long it'll take to fade the volume.
     */
    fadeTo(newVolume: number, duration: number): void;
    /**
     * Create a sub-channel inside this one, muted and volume of that channel will be routed using the parent's.
     * @param name The name of the new channel. It will be "parent's name/" and yours after the slash.
     * @param opt The options
     */
    createChannel(name: string, opt: AudioChannelOpt): AudioChannel;
    /**
     * Change this channel's parent.
     * @param channel The new parent.
     */
    setParent(channel: AudioChannel): void;
};

/**
 * Options for the {@link createChannel `createChannel()`} function.
 *
 * @group Audio
 * @since v4000.0
 */
export type AudioChannelOpt = {
    /**
     * Whether the channel should start muted.
     */
    muted?: boolean;
    /**
     * Starting volume of channel. 1.0 means full volume, 0.5 means half volume.
     */
    volume?: number;
    /**
     * Get the underlying browser AudioContext.
     */
    ctx?: AudioContext;
    /*
     * The node the channel is connected to.
     */
    parentNode?: AudioNode;
    /**
     * Assign a parent channel to this channel.
     */
    parent?: AudioChannel;
};

function updatePaths(child: AudioChannel) {
    child.name = child.parent
        ? `${child.parent.name}/${child.name}`
        : child.name;
    child.children.forEach(updatePaths);
}

function assignParent(child: AudioChannel, parent: AudioChannel) {
    if (child === parent) throw new Error("A channel can't be its own parent");
    if (child.ctx !== parent.ctx) {
        throw new Error("Channels must share an AudioContext");
    }

    // reject cycles: walk up from the new parent
    for (let p: AudioChannel | undefined = parent; p; p = p.parent) {
        if (p === child) throw new Error("Cycle in audio channel hierarchy");
    }

    // detach from old parent
    child.parent?.children.splice(child.parent.children.indexOf(child), 1);

    child.parent = parent;
    parent.children.push(child);

    // replace the audio connection instead of adding a second one
    child.gainNode.disconnect();
    child.gainNode.connect(parent.gainNode);

    updatePaths(child);
}

export function createChannel(
    name: string,
    opt: AudioChannelOpt = {},
): AudioChannel {
    const ctx = opt.ctx ?? _k.audio.ctx;
    const parentNode = opt.parentNode ?? _k.audio.masterNode;
    const gainNode = ctx.createGain();
    const children = [] as AudioChannel[];
    gainNode.gain.value = opt.volume ?? 1;
    gainNode.connect(parentNode);

    let volume = opt.volume ?? 1;
    let muted = opt.muted ?? false;
    gainNode.gain.value = muted ? 0 : volume;
    const audios = new Set<SoundPlay | MusicPlay>();

    const applyGain = (duration = 0) => {
        const now = ctx.currentTime;
        gainNode.gain.cancelScheduledValues(now);
        gainNode.gain.setValueAtTime(gainNode.gain.value, now);
        gainNode.gain.linearRampToValueAtTime(
            muted ? 0 : volume,
            now + duration,
        );
    };

    // have to do it on the gainNode so we don't have to manually work it with every sound
    // this goes to every operation we do regarding channels
    const channel: AudioChannel = {
        name: name,
        node: gainNode,
        parent: undefined,
        children: children,

        get volume() {
            return volume;
        },

        set volume(v: number) {
            volume = Math.max(v, 0);
            applyGain();
        },

        get muted() {
            return this.parent?.muted ? true : muted;
        },

        set muted(v: boolean) {
            if (v == muted) return;
            muted = v;
            applyGain();
        },

        get audios() {
            return audios as ReadonlySet<SoundPlay | MusicPlay>;
        },

        get gainNode() {
            return gainNode;
        },

        playSound(src, opt = {}) {
            // creates an SoundPlay instance with the gainNode created by the channel
            const sound = playSound(src, { ...opt, connectTo: gainNode });
            audios.add(sound);
            return sound;
        },

        playMusic(url: string, opt: MusicPlayOpt = {}) {
            // creates an MusicPlay instance with the gainNode created by the channel
            const music = playMusic(url, { ...opt, connectTo: gainNode });
            audios.add(music);
            return music;
        },

        fadeTo(newVolume: number, duration = 0.5) {
            volume = Math.max(newVolume, 0);
            applyGain(duration);
        },

        addAudio(audio) {
            audios.add(audio);
        },

        clearAudio(audio: SoundPlay | MusicPlay) {
            audios.delete(audio);
        },

        setParent(parent) {
            assignParent(channel, parent);
        },

        createChannel(name, opt) {
            const child = createChannel(name, { ...opt, parent: channel });
            child.parent = channel;
            children.push(child);
            return child;
        },

        clearAll() {
            for (const audio of [...audios]) audios.delete(audio);
        },

        stopAll() {
            for (const audio of [...audios]) audio.stop();
        },

        pauseAll() {
            for (const audio of audios) audio.paused = true;
        },

        resumeAll() {
            for (const audio of audios) audio.paused = false;
        },
    } as AudioChannel;

    if (opt.parent) assignParent(channel, opt.parent);

    return channel;
}
