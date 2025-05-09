"use client";

import { useEffect, useState, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import {
    AudioWaveformIcon,
    ChevronFirstIcon,
    ChevronLastIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
    ChevronsLeftIcon,
    ChevronsRightIcon,
    CopyIcon,
    EyeIcon,
    EyeOffIcon,
    SettingsIcon,
    ShareIcon,
    ZapIcon,
    SlidersHorizontal,
    Grid3X3,
    ClockIcon,
    MonitorIcon,
} from "lucide-react";
import { toast } from "sonner";
import { type ChartConfig, ChartContainer } from "@/components/ui/chart";
import { Bar, BarChart, YAxis } from "recharts";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export default function ControlPanel({ webhook }: { webhook?: string }) {
    const [webhookId, setWebhookId] = useState(webhook || "");
    const [webhookVisible, setWebhookVisible] = useState(webhook !== "");
    const [frequency, setFrequencyState] = useState(50);
    const [currentPower, setCurrentPower] = useState(0);
    const [bars, setBars] = useState<
        { power: number; id: number; index: number }[]
    >([]);

    const intervalRef = useRef<NodeJS.Timeout | null>(null);
    const shockTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const currentPowerRef = useRef(currentPower);

    // Shock control state
    const [selectedPower, setSelectedPower] = useState(50);
    const [selectedDuration, setSelectedDuration] = useState(1000);

    const BAR_COUNT = 60;
    const UPDATE_INTERVAL = 100;

    // Update the ref whenever currentPower changes
    useEffect(() => {
        currentPowerRef.current = currentPower;
    }, [currentPower]);

    useEffect(() => {
        const initialBars = Array.from({ length: BAR_COUNT }, (_, i) => ({
            power: 0,
            id: Date.now() - (BAR_COUNT - i) * UPDATE_INTERVAL,
            index: i,
        }));
        setBars(initialBars);

        // Set up the interval for updating the chart
        intervalRef.current = setInterval(() => {
            setBars((prev) => {
                // Shift all bars to the left (decrease index)
                const shiftedBars = prev
                    .map((bar) => ({
                        ...bar,
                        index: bar.index - 1,
                    }))
                    .filter((bar) => bar.index >= 0); // Remove bars that go out of view

                // Add a new bar at the rightmost position
                const newBar = {
                    power: currentPowerRef.current,
                    id: Date.now(),
                    index: BAR_COUNT - 1,
                };

                return [...shiftedBars, newBar];
            });
        }, UPDATE_INTERVAL);

        // Clean up the interval when the component unmounts
        return () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
            }
            if (shockTimeoutRef.current) {
                clearTimeout(shockTimeoutRef.current);
            }
        };
    }, []); // Empty dependency array means this only runs once on mount

    // Update the interval when currentPower changes
    useEffect(() => {
        // This effect ensures the interval always has access to the latest currentPower value
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
        }

        intervalRef.current = setInterval(() => {
            setBars((prev) => {
                // Shift all bars to the left (decrease index)
                const shiftedBars = prev
                    .map((bar) => ({
                        ...bar,
                        index: bar.index - 1,
                    }))
                    .filter((bar) => bar.index >= 0); // Remove bars that go out of view

                // Add a new bar at the rightmost position
                const newBar = {
                    power: currentPower,
                    id: Date.now(),
                    index: BAR_COUNT - 1,
                };

                return [...shiftedBars, newBar];
            });
        }, UPDATE_INTERVAL);

        return () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
            }
        };
    }, [currentPower]);

    const setFrequency = (value: number) => {
        const newValue = Math.min(Math.max(value, 10), 100);
        setFrequencyState(newValue);
    };

    useEffect(() => {
        // When the webhook is visible, add the webhook to the url
        const url = new URL(window.location.href);
        if (webhookVisible) {
            url.searchParams.set("webhook", webhookId);
            window.history.replaceState({}, "", url.toString());
        } else {
            url.searchParams.delete("webhook");
            window.history.replaceState({}, "", url.toString());
        }
    }, [webhookVisible, webhookId]);

    const shock = async (power: number, duration: number) => {
        await fetch(`https://webhook.xtoys.app/${webhookId}?action=shock&intensity=${power}&frequency=${frequency}&duration=${duration / 1000}`);

        // Clear any existing shock timeout
        if (shockTimeoutRef.current) {
            clearTimeout(shockTimeoutRef.current);
        }

        // Set the current power immediately
        setCurrentPower(power);

        // Reset the power after the duration
        shockTimeoutRef.current = setTimeout(() => {
            setCurrentPower(0);
            shockTimeoutRef.current = null;
        }, duration);
    };

    // Format duration for display
    const formatDuration = (ms: number) => {
        return `${ms / 1000}s`;
    };

    // Sort bars by index for consistent rendering
    const sortedBars = [...bars].sort((a, b) => a.index - b.index);

    const chartConfig = {
        power: {
            label: "Power",
            color: "#F2D478",
        },
    } satisfies ChartConfig;

    return (
        <div className="h-screen w-screen p-4 grid grid-cols-1 lg:grid-cols-[min(550px,33.33%)_1fr] gap-4">
            <div className="flex flex-col max-w-full items-center gap-4">
                <Card
                    className={cn(
                        "w-full transition-all",
                        !webhookId && "border-red-500/50 border-4"
                    )}
                >
                    <CardHeader>
                        <CardTitle>
                            <SettingsIcon className="inline mr-2" size={20} />
                            Webhook Configuration
                        </CardTitle>
                        <CardDescription>Set the webhook ID from XToys</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="flex flex-col items-center gap-2">
                            <Input
                                type={webhookVisible ? "text" : "password"}
                                value={webhookId}
                                onChange={(e) => setWebhookId(e.target.value)}
                                placeholder="Webhook URL"
                                className=""
                            />
                            <div className="flex flex-row items-center gap-2 flex-wrap">
                                <Button
                                    variant="outline"
                                    onClick={() => {
                                        navigator.clipboard.writeText(webhookId)
                                        toast.success("Webhook ID copied to clipboard");
                                    }}
                                >
                                    <CopyIcon />
                                    Copy webhook
                                </Button>
                                <Button
                                    variant="outline"
                                    onClick={() => setWebhookVisible(!webhookVisible)}
                                >
                                    {webhookVisible ? <EyeOffIcon /> : <EyeIcon />}
                                    {webhookVisible ? "Hide webhook" : "Show webhook"}
                                </Button>
                                <Button
                                    variant="outline"
                                    onClick={() => {
                                        const url = `${window.location.origin}${window.location.pathname}?webhook=${webhookId}`;
                                        navigator.clipboard.writeText(url);
                                        toast.success("Page URL copied to clipboard");
                                    }}
                                >
                                    <ShareIcon />
                                    Share page
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card className="w-full">
                    <CardHeader>
                        <CardTitle>
                            <AudioWaveformIcon className="inline mr-2" size={20} />
                            Frequency Control
                        </CardTitle>
                        <CardDescription>
                            Set the frequency of the device during shocks
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="flex flex-col items-center gap-2">
                            <div className="flex flex-row items-center gap-2 flex-wrap">
                                <Button variant="outline" onClick={() => setFrequency(10)} aria-label="Minimum Frequency">
                                    <ChevronFirstIcon />
                                </Button>
                                <Button
                                    variant="outline"
                                    onClick={() => setFrequency(frequency - 10)}
                                    aria-label="Decrease Frequency by 10"
                                >
                                    <ChevronsLeftIcon />
                                </Button>
                                <Button
                                    variant="outline"
                                    onClick={() => setFrequency(frequency - 1)}
                                    aria-label="Decrease Frequency by 1"
                                >
                                    <ChevronLeftIcon />
                                </Button>
                                <Input
                                    type="number"
                                    value={frequency}
                                    onChange={(e) =>
                                        setFrequency(Number.parseInt(e.target.value))
                                    }
                                    className="w-20"
                                    aria-label="Frequency"
                                />
                                <Button
                                    variant="outline"
                                    onClick={() => setFrequency(frequency + 1)}
                                    aria-label="Increase Frequency by 1"
                                >
                                    <ChevronRightIcon />
                                </Button>
                                <Button
                                    variant="outline"
                                    onClick={() => setFrequency(frequency + 10)}
                                    aria-label="Increase Frequency by 10"
                                >
                                    <ChevronsRightIcon />
                                </Button>
                                <Button variant="outline" onClick={() => setFrequency(100)} aria-label="Maximum Frequency">
                                    <ChevronLastIcon />
                                </Button>
                            </div>
                            <Slider
                                value={[frequency]}
                                onValueChange={(value) => setFrequency(value[0])}
                                className="w-full"
                                min={10}
                                max={100}
                                step={1}
                                aria-label="Frequency Slider"
                            />
                        </div>
                    </CardContent>
                </Card>
                <Card className="w-full">
                    <CardHeader>
                        <CardTitle>
                            <MonitorIcon className="inline mr-2" size={20} />
                            Current Power
                        </CardTitle>
                        <CardDescription>Real-time power level</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className={cn("flex flex-col items-center gap-2", currentPower === 100 ? "shake" : currentPower >= 60 ? "small-shake" : "")}>
                            <div
                                className="w-full h-8 rounded-full overflow-hidden relative"
                                style={{
                                    background: `linear-gradient(to right, yellow, orange, red)`,
                                }}
                            >
                                <div
                                    className="absolute top-0 right-0 bg-gray-200 h-full transition-all duration-300 ease-out"
                                    style={{ width: `${100 - currentPower}%` }}
                                ></div>
                            </div>
                            <div className="text-2xl font-bold">{currentPower}%</div>
                        </div>
                    </CardContent>
                </Card>
            </div>
            <div className="flex flex-col gap-4">
                <Card className="w-full">
                    <CardHeader>
                        <CardTitle>
                            <ZapIcon className="inline mr-1" size={20} /> Shock
                        </CardTitle>
                        <CardDescription>Send a shock to the device</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="w-full h-64 mb-4 bg-black/[0.02] rounded-lg p-4 border border-gray-100">
                            <ChartContainer className="w-full h-full" config={chartConfig}>
                                <BarChart
                                    data={sortedBars}
                                    layout="horizontal"
                                    width={500}
                                    height={250}
                                    margin={{ top: 5, right: 5, left: 5, bottom: 5 }}
                                    barGap={0}
                                    barCategoryGap={0}
                                >
                                    <Bar
                                        dataKey="power"
                                        fill="#F2D478"
                                        isAnimationActive={false}
                                        name="Power"
                                        barSize={8}
                                        radius={[0, 0, 0, 0]}
                                    />
                                    <YAxis domain={[0, 100]} hide={true} />
                                </BarChart>
                            </ChartContainer>
                        </div>

                        <Tabs defaultValue="slider">
                            <TabsList className="grid w-full grid-cols-2 mb-4">
                                <TabsTrigger value="slider" className="flex items-center gap-2">
                                    <SlidersHorizontal size={16} />
                                    Slider Mode
                                </TabsTrigger>
                                <TabsTrigger
                                    value="buttons"
                                    className="flex items-center gap-2"
                                >
                                    <Grid3X3 size={16} />
                                    Button Grid
                                </TabsTrigger>
                            </TabsList>

                            <TabsContent value="slider" className="space-y-4">
                                <div className="space-y-4">
                                    <div>
                                        <div className="flex justify-between mb-2">
                                            <span className="text-sm font-medium">
                                                <ZapIcon className="inline mr-1" size={16} /> Power:{" "}
                                                {selectedPower}%
                                            </span>
                                            <span className="text-sm text-muted-foreground">
                                                0-100%
                                            </span>
                                        </div>
                                        <Slider
                                            value={[selectedPower]}
                                            onValueChange={(value) => setSelectedPower(value[0])}
                                            className="w-full"
                                            min={0}
                                            max={100}
                                            step={5}
                                            aria-label="Power Slider"
                                        />
                                    </div>

                                    <div>
                                        <div className="flex justify-between mb-2">
                                            <span className="text-sm font-medium">
                                                <ClockIcon className="inline mr-1" size={16} />{" "}
                                                Duration: {formatDuration(selectedDuration)}
                                            </span>
                                            <span className="text-sm text-muted-foreground">
                                                0.5-5s
                                            </span>
                                        </div>
                                        <Slider
                                            value={[selectedDuration]}
                                            onValueChange={(value) => setSelectedDuration(value[0])}
                                            className="w-full"
                                            min={500}
                                            max={5000}
                                            step={500}
                                            aria-label="Duration Slider"
                                        />
                                    </div>

                                    <Button
                                        className="w-full"
                                        size="lg"
                                        disabled={currentPower > 0}
                                        variant={currentPower > 0 ? "destructive" : "default"}
                                        onClick={() => shock(selectedPower, selectedDuration)}
                                    >
                                        <ZapIcon className="mr-2" size={18} />
                                        Shock ({selectedPower}% for{" "}
                                        {formatDuration(selectedDuration)})
                                    </Button>
                                </div>
                            </TabsContent>

                            <TabsContent value="buttons" className="space-y-4">
                                <div>
                                    <span>
                                        <ZapIcon className="inline mr-1" size={16} /> Power
                                    </span>
                                    <div className="grid grid-cols-5 gap-2">
                                        {Array.from({ length: 10 }, (_, i) => (i + 1) * 10).map(
                                            (power) => (
                                                <Button
                                                    key={`power-${power}`}
                                                    variant={
                                                        selectedPower === power ? "default" : "outline"
                                                    }
                                                    onClick={() => setSelectedPower(power)}
                                                    className="h-10"
                                                >
                                                    {power}%
                                                </Button>
                                            )
                                        )}
                                    </div>
                                </div>
                                <br />
                                <div>
                                    <span>
                                        <ClockIcon className="inline mr-1" size={16} /> Duration
                                    </span>
                                    <div className="grid grid-cols-5 gap-2">
                                        {[0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map((seconds) => {
                                            const ms = seconds * 1000;
                                            return (
                                                <Button
                                                    key={`duration-${ms}`}
                                                    variant={
                                                        selectedDuration === ms ? "default" : "outline"
                                                    }
                                                    onClick={() => setSelectedDuration(ms)}
                                                    className="h-10"
                                                >
                                                    {seconds}s
                                                </Button>
                                            );
                                        })}
                                    </div>
                                </div>

                                <Button
                                    className="w-full"
                                    size="lg"
                                    disabled={currentPower > 0}
                                    variant={currentPower > 0 ? "destructive" : "default"}
                                    onClick={() => shock(selectedPower, selectedDuration)}
                                >
                                    <ZapIcon className="mr-2" size={18} />
                                    Shock ({selectedPower}% for {formatDuration(selectedDuration)})
                                </Button>
                            </TabsContent>
                        </Tabs>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
