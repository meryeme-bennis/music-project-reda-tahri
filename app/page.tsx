'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  Upload,
  Heart,
  Users,
  Music,
} from 'lucide-react'

interface Song {
  id: string
  title: string
  artist: string
  file_url: string
  duration: number
}

interface Playlist {
  id: string
  name: string
  songs: string[]
}

const SAMPLE_SONGS: Song[] = [
  {
    id: '1',
    title: 'Lose Yourself',
    artist: 'Eminem',
    file_url: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Eminem%20-%20Lose%20Yourself-LNPjQuDoi4CKkv7eidBk4TDRO2co0R.mp3',
    duration: 0,
  },
  {
    id: '2',
    title: 'Forgot About Dre (Live Performance)',
    artist: 'Eminem & Dr. Dre',
    file_url: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Eminem%20%26%20Dr.%20Dre%20-%20Forgot%20About%20Dre%20%5BLive%20Performance%5D-ZuEsFVPxQUkqHhT4wmbdT15sNoeCiJ.mp3',
    duration: 0,
  },
  {
    id: '3',
    title: 'Not Afraid',
    artist: 'Eminem',
    file_url: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Eminem%20-%20Not%20Afraid-pL9MnOqRsT2UvWxYzAbCdEfGhIjKlMnO.mp3',
    duration: 0,
  },
]

export default function Home() {
  const [songs, setSongs] = useState<Song[]>(SAMPLE_SONGS)
  const [playlists, setPlaylists] = useState<Playlist[]>([
    {
      id: '1',
      name: 'Eminem',
      songs: ['1', '2', '3'],
    },
    {
      id: '2',
      name: 'Liked Songs',
      songs: [],
    },
  ])
  const [selectedPlaylist, setSelectedPlaylist] = useState<string | null>(null)
  const [currentSong, setCurrentSong] = useState<Song | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(1)
  const [likedSongs, setLikedSongs] = useState<Set<string>>(new Set())
  const [uploadingFile, setUploadingFile] = useState(false)
  const [username, setUsername] = useState('User')
  const audioRef = useRef<HTMLAudioElement>(null)

  // Update Liked Songs playlist when likes change
  useEffect(() => {
    setPlaylists((prev) =>
      prev.map((p) => (p.id === '2' ? { ...p, songs: Array.from(likedSongs) } : p))
    )
  }, [likedSongs])

  // Get songs to display based on selected playlist
  const getDisplayedSongs = () => {
    if (!selectedPlaylist) return songs
    const playlist = playlists.find((p) => p.id === selectedPlaylist)
    if (!playlist) return songs
    return songs.filter((song) => playlist.songs.includes(song.id))
  }

  const displayedSongs = getDisplayedSongs()

  // Audio event handlers
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const updateTime = () => setCurrentTime(audio.currentTime)
    const updateDuration = () => setDuration(audio.duration)
    const handleEnd = () => {
      const currentIndex = displayedSongs.findIndex((s) => s.id === currentSong?.id)
      if (currentIndex < displayedSongs.length - 1) {
        setCurrentSong(displayedSongs[currentIndex + 1])
      }
    }

    audio.addEventListener('timeupdate', updateTime)
    audio.addEventListener('loadedmetadata', updateDuration)
    audio.addEventListener('ended', handleEnd)

    return () => {
      audio.removeEventListener('timeupdate', updateTime)
      audio.removeEventListener('loadedmetadata', updateDuration)
      audio.removeEventListener('ended', handleEnd)
    }
  }, [currentSong, displayedSongs])

  // Play/pause effect
  useEffect(() => {
    const audio = audioRef.current
    if (!audio || !currentSong) return

    if (isPlaying) {
      audio.play().catch((err) => console.error('Play error:', err))
    } else {
      audio.pause()
    }
  }, [isPlaying, currentSong])

  const playSong = (song: Song) => {
    setCurrentSong(song)
    setIsPlaying(true)
  }

  const togglePlayPause = () => {
    if (currentSong) {
      setIsPlaying(!isPlaying)
    }
  }

  const nextSong = () => {
    if (!currentSong) return
    const currentIndex = displayedSongs.findIndex((s) => s.id === currentSong.id)
    if (currentIndex < displayedSongs.length - 1) {
      setCurrentSong(displayedSongs[currentIndex + 1])
      setIsPlaying(true)
    }
  }

  const previousSong = () => {
    if (!currentSong) return
    const currentIndex = displayedSongs.findIndex((s) => s.id === currentSong.id)
    if (currentIndex > 0) {
      setCurrentSong(displayedSongs[currentIndex - 1])
      setIsPlaying(true)
    }
  }

  const toggleLike = (songId: string) => {
    const newLiked = new Set(likedSongs)
    if (newLiked.has(songId)) {
      newLiked.delete(songId)
    } else {
      newLiked.add(songId)
    }
    setLikedSongs(newLiked)
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploadingFile(true)
    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch(`/api/upload?filename=${encodeURIComponent(file.name)}`, {
        method: 'POST',
        body: file,
      })

      if (!response.ok) {
        throw new Error('Upload failed')
      }

      const blob = await response.json()
      
      const newSong: Song = {
        id: Date.now().toString(),
        title: file.name.replace(/\.[^/.]+$/, ''),
        artist: username,
        file_url: blob.url,
        duration: 0,
      }

      setSongs([newSong, ...songs])
      
      // Reset input
      const input = e.target as HTMLInputElement
      if (input) input.value = ''
    } catch (error) {
      console.error('Upload error:', error)
    } finally {
      setUploadingFile(false)
    }
  }

  const formatTime = (time: number) => {
    if (!time || isNaN(time)) return '0:00'
    const minutes = Math.floor(time / 60)
    const seconds = Math.floor(time % 60)
    return `${minutes}:${seconds.toString().padStart(2, '0')}`
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <audio
        ref={audioRef}
        src={currentSong?.file_url}
        onLoadedMetadata={() => {
          if (audioRef.current) setDuration(audioRef.current.duration)
        }}
      />

      {/* Header */}
      <header className="border-b border-slate-700 bg-slate-800/50 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Music className="w-8 h-8 text-blue-500" />
            <h1 className="text-2xl font-bold text-white">MusicHub</h1>
          </div>
          <div className="flex items-center gap-4">
            <Input
              placeholder="Your name"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-32 bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
            />
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main player and songs */}
          <div className="lg:col-span-2 space-y-8">
            {/* Player */}
            {currentSong && (
              <Card className="bg-slate-800 border-slate-700">
                <CardContent className="p-6">
                  <div className="text-center mb-6">
                    <div className="w-48 h-48 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg mx-auto mb-4 flex items-center justify-center">
                      <Music className="w-24 h-24 text-white opacity-50" />
                    </div>
                    <h2 className="text-2xl font-bold text-white">{currentSong.title}</h2>
                    <p className="text-slate-400">{currentSong.artist}</p>
                  </div>

                  {/* Progress */}
                  <div className="space-y-2 mb-6">
                    <input
                      type="range"
                      min="0"
                      max={duration || 0}
                      value={currentTime}
                      onChange={(e) => {
                        const audio = audioRef.current
                        if (audio) audio.currentTime = parseFloat(e.target.value)
                      }}
                      className="w-full"
                    />
                    <div className="flex justify-between text-xs text-slate-400">
                      <span>{formatTime(currentTime)}</span>
                      <span>{formatTime(duration)}</span>
                    </div>
                  </div>

                  {/* Controls */}
                  <div className="flex items-center justify-center gap-4 mb-6">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={previousSong}
                      className="text-white border-slate-600 hover:bg-slate-700"
                    >
                      <SkipBack className="w-4 h-4" />
                    </Button>
                    <Button
                      size="lg"
                      onClick={togglePlayPause}
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      {isPlaying ? (
                        <Pause className="w-6 h-6" />
                      ) : (
                        <Play className="w-6 h-6" />
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={nextSong}
                      className="text-white border-slate-600 hover:bg-slate-700"
                    >
                      <SkipForward className="w-4 h-4" />
                    </Button>
                  </div>

                  {/* Volume */}
                  <div className="flex items-center gap-2">
                    <Volume2 className="w-4 h-4 text-slate-400" />
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.01"
                      value={volume}
                      onChange={(e) => {
                        const vol = parseFloat(e.target.value)
                        setVolume(vol)
                        if (audioRef.current) audioRef.current.volume = vol
                      }}
                      className="flex-1"
                    />
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Upload */}
            <Card className="bg-slate-800 border-slate-700">
              <CardContent className="p-6">
                <label className="flex flex-col items-center justify-center gap-2 p-8 border-2 border-dashed border-slate-600 rounded-lg cursor-pointer hover:border-blue-500 transition">
                  <Upload className="w-8 h-8 text-slate-400" />
                  <span className="text-slate-300">
                    {uploadingFile ? 'Uploading...' : 'Upload MP3'}
                  </span>
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={handleFileUpload}
                    disabled={uploadingFile}
                    className="hidden"
                  />
                </label>
              </CardContent>
            </Card>

            {/* Songs List */}
            <div className="space-y-3">
              <h2 className="text-xl font-bold text-white">
                {selectedPlaylist
                  ? playlists.find((p) => p.id === selectedPlaylist)?.name
                  : 'All Songs'}
              </h2>
              {displayedSongs.length === 0 ? (
                <Card className="bg-slate-800 border-slate-700">
                  <CardContent className="p-6 text-center text-slate-400">
                    {selectedPlaylist === '2'
                      ? 'No liked songs yet. Like some songs to get started!'
                      : 'No songs in this playlist.'}
                  </CardContent>
                </Card>
              ) : (
                displayedSongs.map((song) => (
                  <Card
                    key={song.id}
                    className={`bg-slate-800 border-slate-700 cursor-pointer transition hover:bg-slate-700 ${
                      currentSong?.id === song.id ? 'ring-2 ring-blue-500' : ''
                    }`}
                    onClick={() => playSong(song)}
                  >
                    <CardContent className="p-4 flex items-center justify-between">
                      <div className="flex items-center gap-4 flex-1">
                        <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded flex items-center justify-center">
                          <Music className="w-6 h-6 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-white truncate">{song.title}</p>
                          <p className="text-sm text-slate-400 truncate">{song.artist}</p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                          e.stopPropagation()
                          toggleLike(song.id)
                        }}
                        className="text-slate-400 hover:text-red-500"
                      >
                        <Heart
                          className="w-5 h-5"
                          fill={likedSongs.has(song.id) ? 'currentColor' : 'none'}
                        />
                      </Button>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Playlists */}
            <Card className="bg-slate-800 border-slate-700">
              <CardContent className="p-6">
                <h3 className="font-bold text-white mb-4">Playlists</h3>
                <div className="space-y-2">
                  <Button
                    variant={selectedPlaylist === null ? 'default' : 'ghost'}
                    className="w-full justify-start text-white bg-slate-700 hover:bg-slate-600"
                    onClick={() => setSelectedPlaylist(null)}
                  >
                    <Music className="w-4 h-4 mr-2" />
                    All Songs
                  </Button>
                  {playlists.map((playlist) => (
                    <Button
                      key={playlist.id}
                      variant={selectedPlaylist === playlist.id ? 'default' : 'ghost'}
                      className="w-full justify-start text-white bg-slate-700 hover:bg-slate-600"
                      onClick={() => setSelectedPlaylist(playlist.id)}
                    >
                      {playlist.id === '2' ? (
                        <Heart className="w-4 h-4 mr-2" />
                      ) : (
                        <Music className="w-4 h-4 mr-2" />
                      )}
                      {playlist.name}
                      <span className="ml-auto text-xs text-slate-400">
                        {playlist.songs.length}
                      </span>
                    </Button>
                  ))}
                </div>
              <Button
                variant="ghost"
                className="w-full justify-start text-white bg-slate-700 hover:bg-slate-600 mt-4"
                onClick={() => {
                  const newPlaylistName = prompt('Enter playlist name:')
                  if (newPlaylistName?.trim()) {
                    const newPlaylist: Playlist = {
                      id: Date.now().toString(),
                      name: newPlaylistName,
                      songs: [],
                    }
                    setPlaylists([...playlists, newPlaylist])
                  }
                }}
              >
                <span className="text-lg">+</span>
                <span className="ml-2">New Playlist</span>
              </Button>
              </CardContent>
            </Card>

            {/* Profile */}
            <Card className="bg-slate-800 border-slate-700">
              <CardContent className="p-6">
                <h3 className="font-bold text-white mb-4">My Profile</h3>
                <div className="space-y-2">
                  <p className="text-sm text-slate-400">
                    Username: <span className="text-white">{username}</span>
                  </p>
                  <p className="text-sm text-slate-400">
                    Total Songs: <span className="text-white">{songs.length}</span>
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Stats */}
            <Card className="bg-slate-800 border-slate-700">
              <CardContent className="p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Heart className="w-5 h-5 text-red-500" />
                  <h3 className="font-bold text-white">Liked Songs</h3>
                </div>
                <p className="text-2xl font-bold text-white">{likedSongs.size}</p>
              </CardContent>
            </Card>

            {/* Community */}
            <Card className="bg-slate-800 border-slate-700">
              <CardContent className="p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Users className="w-5 h-5 text-blue-500" />
                  <h3 className="font-bold text-white">Community</h3>
                </div>
                <p className="text-sm text-slate-400">Share your music with others</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
