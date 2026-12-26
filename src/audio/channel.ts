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
     * The name of this channel (eg: "sfx" or "music").
     */
    name: string;
    /**
     * Volume of audios in the channel. 1.0 means full volume, 0.5 means half volume.
     */
    volume: number;
    /**
     * Mute this channel (and everything routed through it).
     */
    muted: boolean;
    /**
     * Whether the channel is paused.
     *
     * All sounds that were paused before or after the change will be handled by you.
     */
    paused: boolean;
    /**
     * The parent of this channel.
     */
    parent?: AudioChannel;
    /**
     * If it's a child, it's the path needed to get to this specific child in the tree.
     *
     * @example
     * ```js
     * const sfx = createChannel("sfx");
     * const beanChannel = sfx.createChannel("bean");
     * debug.log(bean.name); // "sfx/bean"
     * ```
     *
     * Also works with grandparents:
     * @example
     * ```js
     * const first = createChannel("first");
     * const second = first.createChannel("second");
     * const third = second.createChannel("third");
     * debug.log(third.name); // "first/second/third"
     * ```
     */
    readonly path: string;
    /**
     * All the sub-channels that exist on this channel.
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
     * Removes and stops all of the audios in this channel. They won't work afterwards.
     * Propagates to children, clearing this one will also clear the whole hierarhcy.
     */
    clearAll(): void;
    /**
     * Play a sound through this channel. Thin wrapper of {@link playSound `playSound()` } using the same gain node as this channel.
     * @returns A {@link SoundPlay `SoundPlay`}.
     */
    playSound(
        src: string | SoundData,
        opt?: SoundPlayOpt & {
            /** Whether the sound should get cleared from the AudioChannel when it ends. */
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
            /** Whether the music should get cleared from the AudioChannel when it ends. */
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
     * @param name The name of the new channel. It will use the format "parent/child". Also "grandparent/parent/child"
     * @param opt Options for channel
     */
    createChannel(name: string, opt?: AudioChannelOpt): AudioChannel;
    /**
     * Get a sub-channel inside of this one..
     * @param name The path of the channel. It will use the format "parent/child". Also "grandparent/parent/child"
     * @param opt Options for channel
     */
    getChannel(path: string): AudioChannel | undefined;
    /**
     * Change this channel's parent.
     * @param channel The new parent.
     */
    setParent(channel: AudioChannel): void;
    /**
     * Destroy the channel, get rid of all its audios and free its name.
     */
    destroy(): void;
};

/**
 * Options for the {@link createChannel `createChannel()`} function.
 *
 * @group Audio
 * @since v4000.0
 */
export type AudioChannelOpt = {
    /**
     * Whether the channel should start paused.
     */
    paused?: boolean;
    /**
     * Whether the channel should start muted.
     */
    muted?: boolean;
    /**
     * Starting volume of channel. 1.0 means full volume, 0.5 means half volume.
     */
    volume?: number;
    /*
     * The node the channel is connected to.
     */
    parentNode?: AudioNode;
    /**
     * Assign a parent channel to this channel.
     */
    parent?: AudioChannel;
};

// makes sure the name is not a path
const validateName = (n: string) => {
    if (!n || n.includes("/")) {
        throw new Error(`Audio channel: Invalid audio channel name "${n}"`);
    }
};

// gets the tree of a child
function collectTree(child: AudioChannel, out: AudioChannel[] = []) {
    out.push(child);
    for (const c of child.children) collectTree(c, out);
    return out;
}

// assigns the parent of a child
function assignParent(child: AudioChannel, parent: AudioChannel) {
    if (child === parent) {
        throw new Error("Audio channel: A channel can't be its own parent");
    }

    // reject cycles: walk up from the new parent
    for (let p: AudioChannel | undefined = parent; p; p = p.parent) {
        if (p === child) {
            throw new Error("Audio channel: Cycle in audio channel hierarchy");
        }
    }

    // @ts-ignore
    child._resumedByParent();

    if (child.parent) {
        const i = child.parent.children.indexOf(child);
        if (i !== -1) child.parent.children.splice(i, 1);
    }

    child.parent = parent;
    parent.children.push(child);

    // replace the audio connection instead of adding a second one
    child.gainNode.disconnect();
    child.gainNode.connect(parent.gainNode);

    // @ts-ignore
    if (parent.paused) child._pausedByParent();
}

export function createChannel(
    name: string,
    opt: AudioChannelOpt = {},
): AudioChannel {
    const parentNode = opt.parentNode ?? _k.audio.masterNode;
    const gainNode = _k.audio.ctx.createGain();
    const children = [] as AudioChannel[];
    gainNode.connect(parentNode);

    validateName(name);
    let channelName = name;
    let volume = opt.volume ?? 1;
    let muted = opt.muted ?? false;
    let paused = opt.paused ?? false;
    gainNode.gain.value = muted ? 0 : volume;
    const audios = new Set<SoundPlay | MusicPlay>();

    let thisPausedByParent = false;
    let channelChangingSomething = false;
    const audiosPausedByChannel = new Set<SoundPlay | MusicPlay>();

    // updates the gain node's volume
    const applyGain = (duration = 0) => {
        const now = _k.audio.ctx.currentTime;
        gainNode.gain.cancelScheduledValues(now);
        gainNode.gain.setValueAtTime(gainNode.gain.value, now);
        gainNode.gain.linearRampToValueAtTime(
            muted ? 0 : volume,
            now + duration,
        );
    };

    // runs when this one channel is changing an audio's paused prop
    const setAudioPaused = (audio: SoundPlay | MusicPlay, v: boolean) => {
        channelChangingSomething = true;
        // here will check if channel is the one changing something
        // will see that the channel is the one changing the audio
        // so it won't remove it from soundsPausedByChannel
        audio.paused = v;
        channelChangingSomething = false;
    };

    // pauses everything this channel is responsible for (including children)
    function pauseContents() {
        for (const audio of audios) {
            // skips this audio and goes to the next one
            if (audio.paused) continue;

            setAudioPaused(audio, true);
            audiosPausedByChannel.add(audio);
        }

        // @ts-ignore
        for (const child of children) child._pausedByParent();
    }

    // resumes only what this channel paused
    function resumedPausedsByChannel() {
        for (const audio of [...audiosPausedByChannel]) {
            setAudioPaused(audio, false);
        }
        audiosPausedByChannel.clear();
        // @ts-ignore
        for (const child of children) child._resumedByParent();
    }

    // returns a new audio with the changed prop so it stops being paused by channel
    function wrapPausedProp<T extends SoundPlay | MusicPlay>(
        baseAudio: T,
    ): T {
        // takes the base audio and creates the wrap
        const wrapped = Object.create(baseAudio);
        Object.defineProperty(wrapped, "paused", {
            get() {
                return baseAudio.paused;
            },
            set(v: boolean) {
                // if the user is the one changing the audio's paused prop,
                //  remove it from the audiosPausedByChannel set
                if (!channelChangingSomething) {
                    audiosPausedByChannel.delete(wrapped);
                }
                baseAudio.paused = v;
            },
        });

        return wrapped;
    }

    // have to do it on the gainNode so we don't have to manually work it with every sound
    // this goes to every operation we do regarding channels
    const channel: AudioChannel = {
        parent: undefined,
        children: children,
        get path(): string {
            return channel.parent
                ? `${channel.parent.path}/${channelName}`
                : channelName;
        },

        get name() {
            return channelName;
        },

        set name(v) {
            // remove old ref
            if (v === channelName) return;
            validateName(v);

            const registry = _k.app.state.audioChannels;
            const newPath = channel.parent
                ? `${channel.parent.path}/${v}`
                : v;

            if (registry.has(newPath)) {
                throw new Error(
                    `Audio channel: Audio channel "${newPath}" already exists`,
                );
            }

            const tree = collectTree(channel);
            // delete all the old keys
            for (const c of tree) registry.delete(c.path);

            // update the name finally
            channelName = v;

            // set the new keys
            for (const c of tree) registry.set(c.path, c);
        },

        get node() {
            return gainNode;
        },

        get audios() {
            return audios as ReadonlySet<SoundPlay | MusicPlay>;
        },

        get gainNode() {
            return gainNode;
        },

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

        get paused() {
            return paused;
        },

        set paused(v: boolean) {
            // can't resume a child whose parent is still paused
            if (!v && channel.parent?.paused) return;

            // the user took over, so the parent loses pause rights, meaning that now is being paused/unpaused by user
            thisPausedByParent = false;
            if (v === paused) return;

            paused = v;
            if (v) pauseContents();
            else resumedPausedsByChannel();
        },

        _pausedByParent() {
            // already paused by choice of user
            if (paused) return;
            paused = true;
            thisPausedByParent = true;
            pauseContents();
        },
        _resumedByParent() {
            // wasn't paused by parent so don't touch it
            if (!thisPausedByParent) return;
            thisPausedByParent = false;
            paused = false;
            resumedPausedsByChannel();
        },

        playSound(src, opt = {}) {
            const wasPausedByChannel = paused && !opt.paused;
            const baseAudio = playSound(src, {
                ...opt,
                paused: opt.paused || paused,
                connectTo: gainNode,
            });
            const sound = wrapPausedProp(baseAudio);
            // modify play so if the channel is paused play() doesn't override it
            Object.defineProperty(sound, "play", {
                value() {
                    if (sound.paused) sound.paused = false;
                },
            });

            if (wasPausedByChannel) audiosPausedByChannel.add(sound);
            audios.add(sound);

            if (opt?.clearOnEnd) {
                sound.onEnd(() => {
                    audios.delete(sound);
                    audiosPausedByChannel.delete(sound);
                });
            }

            return sound;
        },

        playMusic(url: string, opt = {}) {
            const wasPausedByChannel = paused && !opt.paused;
            const baseMusic = playMusic(url, {
                ...opt,
                paused: opt.paused || paused,
                connectTo: gainNode,
            });
            const music = wrapPausedProp(baseMusic);
            // modify play so if the channel is paused play() doesn't override it
            Object.defineProperty(music, "play", {
                value() {
                    if (music.paused) music.paused = false;
                },
            });

            if (wasPausedByChannel) audiosPausedByChannel.add(music);
            audios.add(music);

            if (opt?.clearOnEnd) {
                music?.onEnd(() => {
                    audios.delete(music);
                    audiosPausedByChannel.delete(music);
                });
            }

            return music;
        },

        fadeTo(newVolume: number, duration = 0.5) {
            volume = Math.max(newVolume, 0);
            applyGain(duration);
        },

        addAudio(audio) {
            audio.connect(gainNode);
            audios.add(audio);
            // if channel is paused and audio is not, pause it
            if (paused && !audio.paused) {
                setAudioPaused(audio, true);
                audiosPausedByChannel.add(audio);
            }
        },

        clearAudio(audio: SoundPlay | MusicPlay) {
            audios.delete(audio);
            audiosPausedByChannel.delete(audio);
        },

        setParent(parent) {
            assignParent(channel, parent);
        },

        createChannel(name, opt) {
            const child = createChannel(name, { ...opt, parent: channel });
            return child;
        },

        getChannel(path) {
            // get the first and the rest of the path
            const [first, ...rest] = path.split("/");
            // look through all of the children if there's a child with the name of the first
            const child = children.find((c) => c.name === first);
            // if child was undefined of there is no rest, just return child (either channel or undefined)
            if (!child || rest.length === 0) return child;
            // else, look through the rest of the paths in the child
            return child.getChannel(rest.join("/"));
        },

        clearAll() {
            for (const audio of audios) {
                audio.stop();
                // sends it to an empty node so that it won't work
                audio.connect(_k.audio.ctx.createGain());
            }
            for (const child of children) child.clearAll();
            audios.clear();
            audiosPausedByChannel.clear();
        },

        destroy() {
            channel.clearAll();
            gainNode.disconnect();
            children.forEach((child) => child.destroy()); // propagates to grand children
            _k.app.state.audioChannels.delete(channel.path);
        },
    } as AudioChannel;

    // change the name
    if (opt.parent) assignParent(channel, opt.parent);

    // check if that path already exists
    if (_k.app.state.audioChannels.has(channel.path)) {
        throw new Error(
            `Audio channel: ${channel.path} already exists. Destroy it or use a different name.`,
        );
    }

    // if no errors, can add it here
    _k.app.state.audioChannels.set(channel.path, channel);

    return channel;
}

export function getAudioChannel(name: string) {
    return _k.app.state.audioChannels.get(name);
}
