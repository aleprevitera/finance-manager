"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Plus,
  Pencil,
  Archive,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  createVenue,
  updateVenue,
  archiveVenue,
  addService,
  updateService,
  archiveService,
  addServiceRate,
  addVenueFixedRate,
} from "@/lib/actions/venues";
import { formatCurrency, formatDate } from "@/lib/utils/format";
import type { VenueWithServices, ServiceWithRates, VenueFixedRate } from "@/lib/types/models";

interface VenuesSettingsProps {
  venues: VenueWithServices[];
  workspaceId: string;
}

export function VenuesSettings({ venues, workspaceId }: VenuesSettingsProps) {
  const router = useRouter();

  // New venue dialog
  const [newVenueOpen, setNewVenueOpen] = useState(false);
  const [newVenueName, setNewVenueName] = useState("");
  const [loading, setLoading] = useState(false);

  // Edit venue dialog
  const [editVenue, setEditVenue] = useState<VenueWithServices | null>(null);
  const [editName, setEditName] = useState("");

  // New service dialog
  const [serviceVenueId, setServiceVenueId] = useState<string | null>(null);
  const [newServiceName, setNewServiceName] = useState("");

  // Edit service dialog
  const [editService, setEditService] = useState<ServiceWithRates | null>(null);
  const [editServiceName, setEditServiceName] = useState("");

  // Add rate dialog
  const [rateService, setRateService] = useState<ServiceWithRates | null>(null);
  const [rateValue, setRateValue] = useState("");
  const [rateFrom, setRateFrom] = useState("");
  const [rateTo, setRateTo] = useState("");

  // Add fixed rate dialog
  const [fixedRateVenueId, setFixedRateVenueId] = useState<string | null>(null);
  const [fixedRateValue, setFixedRateValue] = useState("");
  const [fixedRateFrom, setFixedRateFrom] = useState("");
  const [fixedRateTo, setFixedRateTo] = useState("");

  // Expand state: venues and services
  const [expandedVenues, setExpandedVenues] = useState<Set<string>>(new Set());
  const [expandedServices, setExpandedServices] = useState<Set<string>>(
    new Set()
  );

  function toggleExpand(
    set: Set<string>,
    setter: React.Dispatch<React.SetStateAction<Set<string>>>,
    id: string
  ) {
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function getCurrentRate(service: ServiceWithRates): number | null {
    const today = new Date().toISOString().split("T")[0];
    const sorted = [...service.service_rates].sort(
      (a, b) =>
        new Date(b.effective_from).getTime() -
        new Date(a.effective_from).getTime()
    );
    const current = sorted.find(
      (r) =>
        r.effective_from <= today &&
        (r.effective_to === null || r.effective_to >= today)
    );
    return current?.rate ?? null;
  }

  function getCurrentFixedRate(rates: VenueFixedRate[]): number | null {
    const today = new Date().toISOString().split("T")[0];
    const sorted = [...rates].sort(
      (a, b) =>
        new Date(b.effective_from).getTime() -
        new Date(a.effective_from).getTime()
    );
    const current = sorted.find(
      (r) =>
        r.effective_from <= today &&
        (r.effective_to === null || r.effective_to >= today)
    );
    return current?.amount ?? null;
  }

  // --- Venue handlers ---

  async function handleCreateVenue() {
    if (!newVenueName.trim()) return;
    setLoading(true);
    try {
      await createVenue(workspaceId, newVenueName.trim());
      toast.success("Sede creata");
      setNewVenueName("");
      setNewVenueOpen(false);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Errore nella creazione"
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdateVenue() {
    if (!editVenue || !editName.trim()) return;
    setLoading(true);
    try {
      await updateVenue(editVenue.id, editName.trim());
      toast.success("Sede aggiornata");
      setEditVenue(null);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Errore nell'aggiornamento"
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleArchiveVenue(venueId: string) {
    setLoading(true);
    try {
      await archiveVenue(venueId);
      toast.success("Sede archiviata");
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Errore nell'archiviazione"
      );
    } finally {
      setLoading(false);
    }
  }

  // --- Service handlers ---

  async function handleAddService() {
    if (!serviceVenueId || !newServiceName.trim()) return;
    setLoading(true);
    try {
      await addService(serviceVenueId, newServiceName.trim());
      toast.success("Prestazione aggiunta");
      setServiceVenueId(null);
      setNewServiceName("");
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Errore nell'aggiunta prestazione"
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdateService() {
    if (!editService || !editServiceName.trim()) return;
    setLoading(true);
    try {
      await updateService(editService.id, editServiceName.trim());
      toast.success("Prestazione aggiornata");
      setEditService(null);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Errore nell'aggiornamento"
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleArchiveService(serviceId: string) {
    setLoading(true);
    try {
      await archiveService(serviceId);
      toast.success("Prestazione archiviata");
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Errore nell'archiviazione"
      );
    } finally {
      setLoading(false);
    }
  }

  // --- Rate handler ---

  async function handleAddRate() {
    if (!rateService || !rateValue || !rateFrom) return;
    setLoading(true);
    try {
      await addServiceRate(
        rateService.id,
        parseFloat(rateValue),
        rateFrom,
        rateTo || undefined
      );
      toast.success("Tariffa aggiunta");
      setRateService(null);
      setRateValue("");
      setRateFrom("");
      setRateTo("");
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Errore nell'aggiunta tariffa"
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleAddFixedRate() {
    if (!fixedRateVenueId || !fixedRateValue || !fixedRateFrom) return;
    setLoading(true);
    try {
      await addVenueFixedRate(
        fixedRateVenueId,
        parseFloat(fixedRateValue),
        fixedRateFrom,
        fixedRateTo || undefined
      );
      toast.success("Fisso mensile aggiunto");
      setFixedRateVenueId(null);
      setFixedRateValue("");
      setFixedRateFrom("");
      setFixedRateTo("");
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Errore nell'aggiunta fisso mensile"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-muted-foreground text-sm">
          Gestisci le sedi, le prestazioni e le relative tariffe.
        </p>
        <Button onClick={() => setNewVenueOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Nuova Sede
        </Button>
      </div>

      {venues.length === 0 && (
        <p className="text-muted-foreground py-8 text-center text-sm">
          Nessuna sede configurata. Crea la prima sede per iniziare.
        </p>
      )}

      {venues.map((venue) => {
        const isVenueExpanded = expandedVenues.has(venue.id);
        const activeServices = venue.venue_services.filter(
          (s) => !s.archived
        );

        return (
          <Card key={venue.id}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={() =>
                      toggleExpand(
                        expandedVenues,
                        setExpandedVenues,
                        venue.id
                      )
                    }
                  >
                    {isVenueExpanded ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </Button>
                  <CardTitle className="text-base">{venue.name}</CardTitle>
                  <Badge variant="outline" className="text-xs">
                    {activeServices.length}{" "}
                    {activeServices.length === 1
                      ? "prestazione"
                      : "prestazioni"}
                  </Badge>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      setEditVenue(venue);
                      setEditName(venue.name);
                    }}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleArchiveVenue(venue.id)}
                    disabled={loading}
                  >
                    <Archive className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>

            {isVenueExpanded && (
              <CardContent>
                <Separator className="mb-4" />
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-medium">Prestazioni</h4>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setServiceVenueId(venue.id);
                        setNewServiceName("");
                      }}
                    >
                      <Plus className="mr-2 h-3 w-3" />
                      Aggiungi Prestazione
                    </Button>
                  </div>

                  {activeServices.length === 0 ? (
                    <p className="text-muted-foreground text-sm">
                      Nessuna prestazione configurata.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {activeServices.map((service) => {
                        const currentRate = getCurrentRate(service);
                        const isServiceExpanded = expandedServices.has(
                          service.id
                        );
                        const sortedRates = [...service.service_rates].sort(
                          (a, b) =>
                            new Date(b.effective_from).getTime() -
                            new Date(a.effective_from).getTime()
                        );

                        return (
                          <div
                            key={service.id}
                            className="bg-muted/30 rounded-lg border p-3"
                          >
                            {/* Service header */}
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-5 w-5"
                                  onClick={() =>
                                    toggleExpand(
                                      expandedServices,
                                      setExpandedServices,
                                      service.id
                                    )
                                  }
                                >
                                  {isServiceExpanded ? (
                                    <ChevronDown className="h-3 w-3" />
                                  ) : (
                                    <ChevronRight className="h-3 w-3" />
                                  )}
                                </Button>
                                <span className="text-sm font-medium">
                                  {service.name}
                                </span>
                                {currentRate !== null && (
                                  <Badge variant="secondary" className="text-xs">
                                    {formatCurrency(currentRate)}
                                  </Badge>
                                )}
                              </div>
                              <div className="flex items-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7"
                                  onClick={() => {
                                    setEditService(service);
                                    setEditServiceName(service.name);
                                  }}
                                >
                                  <Pencil className="h-3 w-3" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7"
                                  onClick={() =>
                                    handleArchiveService(service.id)
                                  }
                                  disabled={loading}
                                >
                                  <Archive className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>

                            {/* Rate history (expanded) */}
                            {isServiceExpanded && (
                              <div className="mt-3 space-y-2 pl-7">
                                <div className="flex items-center justify-between">
                                  <span className="text-muted-foreground text-xs font-medium">
                                    Storico Tariffe
                                  </span>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-7 text-xs"
                                    onClick={() => {
                                      setRateService(service);
                                      setRateValue("");
                                      setRateFrom("");
                                      setRateTo("");
                                    }}
                                  >
                                    <Plus className="mr-1 h-3 w-3" />
                                    Aggiungi Tariffa
                                  </Button>
                                </div>

                                {sortedRates.length === 0 ? (
                                  <p className="text-muted-foreground text-xs">
                                    Nessuna tariffa configurata.
                                  </p>
                                ) : (
                                  <div className="space-y-1">
                                    {sortedRates.map((rate) => (
                                      <div
                                        key={rate.id}
                                        className="bg-muted/50 flex items-center justify-between rounded-md px-3 py-1.5 text-xs"
                                      >
                                        <span className="font-medium">
                                          {formatCurrency(rate.rate)}
                                        </span>
                                        <span className="text-muted-foreground">
                                          {formatDate(rate.effective_from)}
                                          {rate.effective_to
                                            ? ` - ${formatDate(rate.effective_to)}`
                                            : " - Attuale"}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <Separator className="my-4" />

                {/* Fixed Monthly Rate Section */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-medium">Fisso Mensile</h4>
                      {(() => {
                        const currentFixed = getCurrentFixedRate(venue.venue_fixed_rates ?? []);
                        return currentFixed !== null ? (
                          <Badge variant="secondary" className="text-xs">
                            {formatCurrency(currentFixed)}
                          </Badge>
                        ) : null;
                      })()}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setFixedRateVenueId(venue.id);
                        setFixedRateValue("");
                        setFixedRateFrom("");
                        setFixedRateTo("");
                      }}
                    >
                      <Plus className="mr-2 h-3 w-3" />
                      Aggiungi Fisso
                    </Button>
                  </div>

                  {(!venue.venue_fixed_rates || venue.venue_fixed_rates.length === 0) ? (
                    <p className="text-muted-foreground text-sm">
                      Nessun fisso mensile configurato.
                    </p>
                  ) : (
                    <div className="space-y-1">
                      {[...venue.venue_fixed_rates]
                        .sort(
                          (a, b) =>
                            new Date(b.effective_from).getTime() -
                            new Date(a.effective_from).getTime()
                        )
                        .map((rate) => (
                          <div
                            key={rate.id}
                            className="bg-muted/50 flex items-center justify-between rounded-md px-3 py-1.5 text-xs"
                          >
                            <span className="font-medium">
                              {formatCurrency(rate.amount)}
                            </span>
                            <span className="text-muted-foreground">
                              {formatDate(rate.effective_from)}
                              {rate.effective_to
                                ? ` - ${formatDate(rate.effective_to)}`
                                : " - Attuale"}
                            </span>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              </CardContent>
            )}
          </Card>
        );
      })}

      {/* New Venue Dialog */}
      <Dialog open={newVenueOpen} onOpenChange={setNewVenueOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nuova Sede</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="venue-name">Nome</Label>
              <Input
                id="venue-name"
                value={newVenueName}
                onChange={(e) => setNewVenueName(e.target.value)}
                placeholder="Nome della sede"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setNewVenueOpen(false)}
              disabled={loading}
            >
              Annulla
            </Button>
            <Button onClick={handleCreateVenue} disabled={loading}>
              Crea
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Venue Dialog */}
      <Dialog
        open={editVenue !== null}
        onOpenChange={(open) => !open && setEditVenue(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Modifica Sede</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-venue-name">Nome</Label>
              <Input
                id="edit-venue-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditVenue(null)}
              disabled={loading}
            >
              Annulla
            </Button>
            <Button onClick={handleUpdateVenue} disabled={loading}>
              Salva
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Service Dialog */}
      <Dialog
        open={serviceVenueId !== null}
        onOpenChange={(open) => !open && setServiceVenueId(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Aggiungi Prestazione</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="service-name">Nome Prestazione</Label>
              <Input
                id="service-name"
                value={newServiceName}
                onChange={(e) => setNewServiceName(e.target.value)}
                placeholder="Es: Visita specialistica"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setServiceVenueId(null)}
              disabled={loading}
            >
              Annulla
            </Button>
            <Button onClick={handleAddService} disabled={loading}>
              Aggiungi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Service Dialog */}
      <Dialog
        open={editService !== null}
        onOpenChange={(open) => !open && setEditService(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Modifica Prestazione</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-service-name">Nome Prestazione</Label>
              <Input
                id="edit-service-name"
                value={editServiceName}
                onChange={(e) => setEditServiceName(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditService(null)}
              disabled={loading}
            >
              Annulla
            </Button>
            <Button onClick={handleUpdateService} disabled={loading}>
              Salva
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Rate Dialog */}
      <Dialog
        open={rateService !== null}
        onOpenChange={(open) => !open && setRateService(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Aggiungi Tariffa
              {rateService ? ` - ${rateService.name}` : ""}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="rate-value">Tariffa (EUR)</Label>
              <Input
                id="rate-value"
                type="number"
                step="0.01"
                min="0"
                value={rateValue}
                onChange={(e) => setRateValue(e.target.value)}
                placeholder="0.00"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="rate-from">Valida dal</Label>
              <Input
                id="rate-from"
                type="date"
                value={rateFrom}
                onChange={(e) => setRateFrom(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="rate-to">Valida fino al (opzionale)</Label>
              <Input
                id="rate-to"
                type="date"
                value={rateTo}
                onChange={(e) => setRateTo(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setRateService(null)}
              disabled={loading}
            >
              Annulla
            </Button>
            <Button onClick={handleAddRate} disabled={loading}>
              Aggiungi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Add Fixed Rate Dialog */}
      <Dialog
        open={fixedRateVenueId !== null}
        onOpenChange={(open) => !open && setFixedRateVenueId(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Aggiungi Fisso Mensile</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="fixed-rate-value">Importo (EUR)</Label>
              <Input
                id="fixed-rate-value"
                type="number"
                step="0.01"
                min="0"
                value={fixedRateValue}
                onChange={(e) => setFixedRateValue(e.target.value)}
                placeholder="0.00"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fixed-rate-from">Valido dal</Label>
              <Input
                id="fixed-rate-from"
                type="date"
                value={fixedRateFrom}
                onChange={(e) => setFixedRateFrom(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fixed-rate-to">Valido fino al (opzionale)</Label>
              <Input
                id="fixed-rate-to"
                type="date"
                value={fixedRateTo}
                onChange={(e) => setFixedRateTo(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setFixedRateVenueId(null)}
              disabled={loading}
            >
              Annulla
            </Button>
            <Button onClick={handleAddFixedRate} disabled={loading}>
              Aggiungi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
